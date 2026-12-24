//! A small API for the tests (notes and an echo stream), its router, and a test server that speaks the wire the
//! way a real one does: `POST /api/<name>` and one WebSocket at `/api/mux`, behind a bearer token.

#![allow(dead_code, reason = "each test binary uses part of the support")]

use am_remote::host::{Feed, Next, Router};
use am_remote::{
    Catalog, Down, ErrorCode, ErrorDoc, Example, Examples, Group, Kind, Method, Outcome, Owner, Place, Reply, Request,
    Risk, Script, Scripts, Seq, Stream, StreamId, Up, WireError,
};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::mpsc::Sender;
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub const TOKEN: &str = "secret-token";

const PLACE: Place = Place::new("notes", "notes-api");
const NOTES: Group = Group {
    title: "Notes",
    about: "The person's notes.",
    owner: Owner::Harness("Notes"),
    contract: PLACE,
    handlers: PLACE,
    logic: PLACE,
};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct NoteRef {
    pub id: u64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct Note {
    pub id: u64,
    pub text: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct SaveParams {
    pub request_id: am_remote::RequestId,
    pub note: Note,
}

#[derive(JsonSchema)]
pub struct GetNote;

impl Method for GetNote {
    const NAME: &'static str = "note/get";
    const KIND: Kind = Kind::Query;
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = Note;
}

#[derive(JsonSchema)]
pub struct SaveNote;

impl Method for SaveNote {
    const NAME: &'static str = "note/save";
    const KIND: Kind = Kind::Command { risk: Risk::Plain };
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = SaveParams;
    type Result = NoteRef;
}

/// Says what the client sends, after a snapshot of the word it opened with.
#[derive(JsonSchema)]
pub struct Echo;

impl Stream for Echo {
    const NAME: &'static str = "note/echo";
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = String;
    type Item = String;
    type Uplink = String;
}

/// A listed method nobody serves.
#[derive(JsonSchema)]
pub struct Burn;

impl Method for Burn {
    const NAME: &'static str = "note/burn";
    const KIND: Kind = Kind::Command { risk: Risk::Destructive };
    const GROUP: &'static Group = &NOTES;
    const ERRORS: &'static [ErrorDoc] = &[];
    type Params = NoteRef;
    type Result = NoteRef;
}

impl Examples for GetNote {
    fn examples() -> Vec<Example<NoteRef, Note>> {
        Vec::new()
    }
}

impl Examples for SaveNote {
    fn examples() -> Vec<Example<SaveParams, NoteRef>> {
        Vec::new()
    }
}

impl Examples for Burn {
    fn examples() -> Vec<Example<NoteRef, NoteRef>> {
        Vec::new()
    }
}

impl Scripts for Echo {
    fn scripts() -> Vec<Script<String, String>> {
        Vec::new()
    }
}

pub fn catalog() -> Catalog {
    Catalog::new().method::<GetNote>().method::<SaveNote>().method::<Burn>().stream::<Echo>()
}

/// The notes router; `saved` counts the saves that ran, `closed` is told when an echo stream's uplink closes.
pub fn router(saved: Arc<Mutex<u32>>, closed: Sender<()>) -> Router {
    let closed = Mutex::new(closed);
    Router::new(&catalog())
        .on::<GetNote>(|r: NoteRef| {
            if r.id == 1 {
                Ok(Note { id: 1, text: "第一".into() })
            } else {
                Err(WireError::new(ErrorCode::from_static("note/not-found"), format!("no note {}", r.id)))
            }
        })
        .on::<SaveNote>(move |p: SaveParams| {
            *saved.lock().unwrap() += 1;
            Ok(NoteRef { id: p.note.id })
        })
        .feed::<Echo>(move |word, uplink| {
            let (feeder, feed) = Feed::start(word);
            let closed = closed.lock().unwrap().clone();
            std::thread::spawn(move || {
                while let Some(Ok(item)) = uplink.recv() {
                    if !feeder.send(format!("echo {item}")) {
                        break;
                    }
                }
                let _ = closed.send(());
            });
            Ok(feed)
        })
}

/// A test server for `router`: its address.
pub fn serve(router: Arc<Router>) -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    std::thread::spawn(move || {
        for conn in listener.incoming().flatten() {
            let router = Arc::clone(&router);
            std::thread::spawn(move || connection(conn, &router));
        }
    });
    addr
}

fn connection(conn: TcpStream, router: &Router) {
    let mut head = [0u8; 64];
    let n = conn.peek(&mut head).unwrap_or(0);
    if head[..n].starts_with(b"GET /api/mux") {
        mux(conn, router);
    } else {
        call(conn, router);
    }
}

fn call(conn: TcpStream, router: &Router) {
    let mut reader = BufReader::new(conn.try_clone().unwrap());
    let mut line = String::new();
    reader.read_line(&mut line).unwrap();
    let path = line.split_whitespace().nth(1).unwrap_or_default().to_owned();
    let (mut length, mut authorised) = (0usize, false);
    loop {
        let mut header = String::new();
        reader.read_line(&mut header).unwrap();
        let header = header.trim_end();
        if header.is_empty() {
            break;
        }
        let (name, value) = header.split_once(':').unwrap_or_default();
        match name.to_ascii_lowercase().as_str() {
            "content-length" => length = value.trim().parse().unwrap_or(0),
            "authorization" => authorised = value.trim() == format!("Bearer {TOKEN}"),
            _ => {}
        }
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).unwrap();
    let (status, text) = if authorised {
        let request: Request<Value> = serde_json::from_slice(&body).unwrap();
        let name = path.trim_start_matches("/api/");
        let reply = Reply { rpc_id: request.rpc_id, result: Outcome::from(router.call(name, request.args)) };
        ("200 OK", serde_json::to_string(&reply).unwrap())
    } else {
        ("401 Unauthorized", "sign in first".to_owned())
    };
    let mut conn = conn;
    let _ = write!(
        conn,
        "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{text}",
        text.len()
    );
}

struct Open {
    items: Feed<Value>,
    uplink: Option<Sender<Value>>,
    seq: Seq,
}

fn mux(conn: TcpStream, router: &Router) {
    let check = |request: &tungstenite::handshake::server::Request, response| {
        let ok =
            request.headers().get("authorization").and_then(|v| v.to_str().ok()) == Some(&format!("Bearer {TOKEN}"));
        if ok {
            Ok(response)
        } else {
            let mut refused = tungstenite::handshake::server::ErrorResponse::new(Some("sign in first".into()));
            *refused.status_mut() = tungstenite::http::StatusCode::UNAUTHORIZED;
            Err(refused)
        }
    };
    let Ok(mut socket) = tungstenite::accept_hdr(conn, check) else { return };
    socket.get_ref().set_read_timeout(Some(Duration::from_millis(10))).unwrap();
    let mut streams: HashMap<StreamId, Open> = HashMap::new();
    loop {
        match socket.read() {
            Ok(tungstenite::Message::Text(text)) => match serde_json::from_str::<Up<Value, Value>>(text.as_str()) {
                Ok(Up::Open { stream, method, params, .. }) => match router.open(&method, params) {
                    Ok(opened) => {
                        streams
                            .insert(stream, Open { items: opened.items, uplink: Some(opened.uplink), seq: Seq::FIRST });
                    }
                    Err(error) => send(&mut socket, &Down::Error { stream, error }),
                },
                Ok(Up::Item { stream, value }) => {
                    if let Some(tx) = streams.get(&stream).and_then(|o| o.uplink.as_ref()) {
                        let _ = tx.send(value);
                    }
                }
                Ok(Up::End { stream }) => {
                    if let Some(open) = streams.get_mut(&stream) {
                        open.uplink = None;
                    }
                }
                Ok(Up::Cancel { stream }) => {
                    streams.remove(&stream);
                }
                _ => {}
            },
            Ok(tungstenite::Message::Close(_)) => return,
            Ok(_) => {}
            Err(tungstenite::Error::Io(e))
                if matches!(e.kind(), std::io::ErrorKind::WouldBlock | std::io::ErrorKind::TimedOut) => {}
            Err(_) => return,
        }
        let mut done = Vec::new();
        for (stream, open) in &mut streams {
            loop {
                match open.items.next(Duration::ZERO) {
                    Next::Item(value) => {
                        send(&mut socket, &Down::Item { stream: *stream, seq: open.seq, value });
                        open.seq = open.seq.next();
                    }
                    Next::Idle => break,
                    Next::End => {
                        send(&mut socket, &Down::<Value>::End { stream: *stream });
                        done.push(*stream);
                        break;
                    }
                    Next::Error(error) => {
                        send(&mut socket, &Down::<Value>::Error { stream: *stream, error });
                        done.push(*stream);
                        break;
                    }
                }
            }
        }
        for stream in done {
            streams.remove(&stream);
        }
    }
}

fn send(socket: &mut tungstenite::WebSocket<TcpStream>, frame: &Down<Value>) {
    let _ = socket.send(tungstenite::Message::text(serde_json::to_string(frame).unwrap()));
}
