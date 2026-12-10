//! The transport to a server: unary calls as `POST /api/<namespace>/<method>`, every stream on one WebSocket at
//! `/api/mux`, each request signed in with the server's token (`Authorization: Bearer …`). The WebSocket opens
//! with the first stream; one thread owns it, sends the client's frames and hands each stream its items. A lost
//! connection ends every open stream with [`UNREACHABLE`]; the next stream opens a new connection.

use crate::{Opened, Transport, UNAUTHORIZED, UNREACHABLE};
use am_remote::host::{Feed, Feeder};
use am_remote::{Down, ErrorCode, Reply, Request, RpcId, StreamId, Up, WireError};
use serde_json::Value;
use std::collections::HashMap;
use std::io::ErrorKind;
use std::net::TcpStream;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;
use tungstenite::client::IntoClientRequest;
use tungstenite::stream::MaybeTlsStream;
use tungstenite::{Message, WebSocket};

/// How long a call may take before the client gives up on it.
const CALL_WAIT: Duration = Duration::from_secs(120);
/// How long opening a stream waits for its snapshot.
const OPEN_WAIT: Duration = Duration::from_secs(30);
/// How often the connection's thread looks for frames to send between reads.
const TICK: Duration = Duration::from_millis(20);

/// A server's address and token.
pub struct Remote {
    base: String,
    token: String,
    agent: ureq::Agent,
    calls: AtomicU64,
    mux: Mutex<Option<Arc<Mux>>>,
}

impl std::fmt::Debug for Remote {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Remote").field("base", &self.base).finish_non_exhaustive()
    }
}

impl Remote {
    /// The server at `base` (`http://host:port`, no trailing slash needed), signed in with `token`.
    #[must_use]
    pub fn new(base: &str, token: &str) -> Remote {
        let config = ureq::Agent::config_builder().http_status_as_error(false).timeout_global(Some(CALL_WAIT)).build();
        Remote {
            base: base.trim_end_matches('/').to_owned(),
            token: token.to_owned(),
            agent: ureq::Agent::new_with_config(config),
            calls: AtomicU64::new(0),
            mux: Mutex::new(None),
        }
    }

    /// The open connection, or a new one when none is open or the last one was lost.
    fn mux(&self) -> Result<Arc<Mux>, WireError> {
        let mut held = self.mux.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(mux) = held.as_ref().filter(|m| m.alive.load(Ordering::SeqCst)) {
            return Ok(Arc::clone(mux));
        }
        let mux = Mux::connect(&self.base, &self.token)?;
        *held = Some(Arc::clone(&mux));
        Ok(mux)
    }
}

impl Transport for Remote {
    fn call(&self, name: &str, args: Value) -> Result<Value, WireError> {
        let rpc_id = RpcId(format!("c{}", self.calls.fetch_add(1, Ordering::Relaxed)));
        let body = serde_json::to_vec(&Request { rpc_id, args })
            .map_err(|e| WireError::new(ErrorCode::REQUEST_INVALID, e.to_string()))?;
        let mut response = self
            .agent
            .post(format!("{}/api/{name}", self.base))
            .header("Authorization", format!("Bearer {}", self.token))
            .header("Content-Type", "application/json")
            .send(&body[..])
            .map_err(|e| unreachable(&self.base, &e))?;
        let status = response.status().as_u16();
        let text = response.body_mut().read_to_string().map_err(|e| unreachable(&self.base, &e))?;
        match status {
            200 => serde_json::from_str::<Reply<Value>>(&text)
                .map_err(|e| WireError::new(ErrorCode::INTERNAL, format!("{name}: the reply is not a reply: {e}")))
                .and_then(|reply| reply.result.into_result()),
            401 | 403 => Err(WireError::new(UNAUTHORIZED, text)),
            _ => Err(WireError::new(ErrorCode::INTERNAL, format!("{name}: HTTP {status}: {text}"))),
        }
    }

    fn open(&self, name: &str, params: Value) -> Result<Opened, WireError> {
        self.mux()?.open(name, params)
    }
}

fn unreachable(base: &str, e: &dyn std::fmt::Display) -> WireError {
    WireError::new(UNREACHABLE, format!("{base}: {e}"))
}

/// One WebSocket and the streams on it.
struct Mux {
    out: Sender<Up<Value, Value>>,
    routes: Arc<Mutex<Routes>>,
    alive: Arc<AtomicBool>,
    next: AtomicU64,
}

/// Where each stream's frames go: a stream still waiting for its snapshot, or one that has it.
#[derive(Default)]
struct Routes {
    opening: HashMap<StreamId, Sender<Result<Feed<Value>, WireError>>>,
    open: HashMap<StreamId, Feeder<Value>>,
}

impl Mux {
    fn connect(base: &str, token: &str) -> Result<Arc<Mux>, WireError> {
        let ws_url = format!("{}/api/mux", base.replacen("http://", "ws://", 1));
        let mut request = ws_url.as_str().into_client_request().map_err(|e| unreachable(base, &e))?;
        let bearer = format!("Bearer {token}").parse().map_err(|e| unreachable(base, &e))?;
        request.headers_mut().insert("Authorization", bearer);
        let (socket, response) = tungstenite::connect(request).map_err(|e| match e {
            tungstenite::Error::Http(r) if matches!(r.status().as_u16(), 401 | 403) => {
                WireError::new(UNAUTHORIZED, format!("{base}: the server refused the token"))
            }
            e => unreachable(base, &e),
        })?;
        drop(response);
        if let MaybeTlsStream::Plain(tcp) = socket.get_ref() {
            tcp.set_read_timeout(Some(TICK)).map_err(|e| unreachable(base, &e))?;
        }
        let (out, frames) = mpsc::channel();
        let routes = Arc::new(Mutex::new(Routes::default()));
        let alive = Arc::new(AtomicBool::new(true));
        let mux =
            Arc::new(Mux { out, routes: Arc::clone(&routes), alive: Arc::clone(&alive), next: AtomicU64::new(1) });
        let base = base.to_owned();
        std::thread::Builder::new()
            .name("api-mux".into())
            .spawn(move || run(socket, &frames, &routes, &alive, &base))
            .map_err(|e| unreachable("api-mux", &e))?;
        Ok(mux)
    }

    fn open(&self, name: &str, params: Value) -> Result<Opened, WireError> {
        let stream = StreamId(self.next.fetch_add(1, Ordering::Relaxed));
        let (tx, rx) = mpsc::channel();
        self.routes.lock().unwrap_or_else(PoisonError::into_inner).opening.insert(stream, tx);
        let open = Up::Open { stream, method: name.to_owned(), params, after: None };
        if self.out.send(open).is_err() {
            return Err(WireError::new(UNREACHABLE, "the connection to the host is closed"));
        }
        let items = match rx.recv_timeout(OPEN_WAIT) {
            Ok(result) => result?,
            Err(RecvTimeoutError::Timeout) => {
                self.routes.lock().unwrap_or_else(PoisonError::into_inner).opening.remove(&stream);
                let _ = self.out.send(Up::Cancel { stream });
                return Err(WireError::new(UNREACHABLE, format!("{name}: the host sent no snapshot")));
            }
            Err(RecvTimeoutError::Disconnected) => {
                return Err(WireError::new(UNREACHABLE, "the connection to the host was lost"));
            }
        };
        let (uplink, close) = (self.out.clone(), self.out.clone());
        let routes = Arc::clone(&self.routes);
        Ok(Opened {
            items,
            uplink: Box::new(move |value| uplink.send(Up::Item { stream, value }).is_ok()),
            close: Box::new(move || {
                routes.lock().unwrap_or_else(PoisonError::into_inner).open.remove(&stream);
                let _ = close.send(Up::Cancel { stream });
            }),
        })
    }
}

/// The connection's thread: sends what the client queued, reads what the host sent, until either side closes.
fn run(
    mut socket: WebSocket<MaybeTlsStream<TcpStream>>,
    frames: &Receiver<Up<Value, Value>>,
    routes: &Mutex<Routes>,
    alive: &AtomicBool,
    base: &str,
) {
    let lost = loop {
        if let Some(end) = flush(&mut socket, frames) {
            break format!("{base}: {end}");
        }
        match socket.read() {
            Ok(Message::Text(text)) => {
                if let Ok(frame) = serde_json::from_str::<Down<Value>>(text.as_str()) {
                    route(frame, routes, &mut socket);
                }
            }
            Ok(Message::Close(_)) => break format!("{base}: the host closed the connection"),
            Ok(_) => {}
            Err(tungstenite::Error::Io(e)) if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => {}
            Err(e) => break format!("{base}: {e}"),
        }
    };
    alive.store(false, Ordering::SeqCst);
    let mut held = routes.lock().unwrap_or_else(PoisonError::into_inner);
    for (_, tx) in held.opening.drain() {
        let _ = tx.send(Err(WireError::new(UNREACHABLE, lost.clone())));
    }
    for (_, feeder) in held.open.drain() {
        feeder.fail(WireError::new(UNREACHABLE, lost.clone()));
    }
}

/// Sends every frame the client queued; why the connection ends, when it does.
fn flush(socket: &mut WebSocket<MaybeTlsStream<TcpStream>>, frames: &Receiver<Up<Value, Value>>) -> Option<String> {
    loop {
        match frames.try_recv() {
            Ok(frame) => {
                let Ok(text) = serde_json::to_string(&frame) else { continue };
                if let Err(e) = socket.send(Message::text(text)) {
                    return Some(e.to_string());
                }
            }
            Err(mpsc::TryRecvError::Empty) => return None,
            Err(mpsc::TryRecvError::Disconnected) => {
                let _ = socket.close(None);
                return Some("the client closed the connection".to_owned());
            }
        }
    }
}

/// Hands one frame to its stream: the first item opens the stream's feed, later ones feed it.
fn route(frame: Down<Value>, routes: &Mutex<Routes>, socket: &mut WebSocket<MaybeTlsStream<TcpStream>>) {
    let mut held = routes.lock().unwrap_or_else(PoisonError::into_inner);
    match frame {
        Down::Item { stream, value, .. } => {
            if let Some(tx) = held.opening.remove(&stream) {
                let (feeder, feed) = Feed::start(value);
                if tx.send(Ok(feed)).is_ok() {
                    held.open.insert(stream, feeder);
                }
            } else if let Some(feeder) = held.open.get(&stream) {
                if !feeder.send(value) {
                    held.open.remove(&stream);
                    let cancel = serde_json::to_string(&Up::<Value, Value>::Cancel { stream });
                    if let Ok(text) = cancel {
                        let _ = socket.send(Message::text(text));
                    }
                }
            }
        }
        Down::End { stream } => {
            held.opening.remove(&stream);
            held.open.remove(&stream);
        }
        Down::Error { stream, error } => {
            if let Some(tx) = held.opening.remove(&stream) {
                let _ = tx.send(Err(error));
            } else if let Some(feeder) = held.open.remove(&stream) {
                feeder.fail(error);
            }
        }
        _ => {}
    }
}
