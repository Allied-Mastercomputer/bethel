//! A blocking client of a harness API (`am-remote`): typed calls ([`Client::call`]) and streams
//! ([`Client::follow`]) over one of two transports, in process over a host router ([`Client::local`]) or over HTTP
//! and one WebSocket to a server ([`Client::remote`]). The same frontend code runs on either. [`sessions`] is the
//! session port (`am-session-proto`) over the session contract (`am-session-api`), so an agent screen drives
//! sessions the same way in process and across processes.

mod local;
mod remote;
pub mod sessions;

use am_remote::host::{Feed, Router};
use am_remote::{ErrorCode, Method, Stream, WireError};
use serde_json::Value;
use std::marker::PhantomData;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub use am_remote::host::Next;
pub use remote::Remote;

/// The host could not be reached, or the connection to it was lost.
pub const UNREACHABLE: ErrorCode = ErrorCode::from_static("host/unreachable");
/// The host refused the client's token.
pub const UNAUTHORIZED: ErrorCode = ErrorCode::from_static("host/unauthorized");

/// How a client reaches its host: calls and streams by name, as JSON values.
pub trait Transport: Send + Sync {
    /// Calls method `name` with `args`.
    fn call(&self, name: &str, args: Value) -> Result<Value, WireError>;

    /// Opens stream `name` with `params`; its first item is the stream's snapshot.
    fn open(&self, name: &str, params: Value) -> Result<Opened, WireError>;
}

/// A stream a transport opened: its items, how to send the client's items on it, and what closes it.
pub struct Opened {
    pub items: Feed<Value>,
    pub uplink: Box<dyn Fn(Value) -> bool + Send + Sync>,
    pub close: Box<dyn FnOnce() + Send>,
}

impl std::fmt::Debug for Opened {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Opened").finish_non_exhaustive()
    }
}

/// A client of one host. Cloning it shares the transport.
#[derive(Clone)]
pub struct Client {
    transport: Arc<dyn Transport>,
}

impl std::fmt::Debug for Client {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Client").finish_non_exhaustive()
    }
}

impl Client {
    /// A client over any transport.
    #[must_use]
    pub fn new(transport: Arc<dyn Transport>) -> Client {
        Client { transport }
    }

    /// A client in the host's own process: every call goes straight to `router`.
    #[must_use]
    pub fn local(router: Arc<Router>) -> Client {
        Client::new(Arc::new(local::Local::new(router)))
    }

    /// A client of the server at `base` (`http://127.0.0.1:7341`), signed in with `token`.
    #[must_use]
    pub fn remote(base: &str, token: &str) -> Client {
        Client::new(Arc::new(Remote::new(base, token)))
    }

    /// Calls method `M`.
    ///
    /// # Errors
    /// The host's error, or [`UNREACHABLE`] / [`UNAUTHORIZED`] when the call did not reach it.
    pub fn call<M: Method>(&self, params: &M::Params) -> Result<M::Result, WireError> {
        let args = serde_json::to_value(params).map_err(|e| invalid(M::NAME, &e))?;
        let value = self.transport.call(M::NAME, args)?;
        serde_json::from_value(value).map_err(|e| invalid(M::NAME, &e))
    }

    /// Opens stream `S`: its snapshot first, then its items as they come. Dropping the follow closes the stream.
    ///
    /// # Errors
    /// The host refused to open it, or could not be reached.
    pub fn follow<S: Stream>(&self, params: &S::Params) -> Result<Follow<S>, WireError> {
        let params = serde_json::to_value(params).map_err(|e| invalid(S::NAME, &e))?;
        let opened = self.transport.open(S::NAME, params)?;
        Ok(Follow { opened: Some(opened), _stream: PhantomData })
    }
}

/// An open stream of `S`.
pub struct Follow<S: Stream> {
    opened: Option<Opened>,
    _stream: PhantomData<fn() -> S>,
}

impl<S: Stream> std::fmt::Debug for Follow<S> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Follow").field("stream", &S::NAME).finish_non_exhaustive()
    }
}

impl<S: Stream> Follow<S> {
    /// The next item, waiting at most `wait`. An item that does not fit `S::Item` ends the stream with an error.
    #[must_use]
    pub fn next(&self, wait: Duration) -> Next<S::Item> {
        let Some(opened) = &self.opened else { return Next::End };
        match opened.items.next(wait) {
            Next::Item(value) => match serde_json::from_value(value) {
                Ok(item) => Next::Item(item),
                Err(e) => Next::Error(invalid(S::NAME, &e)),
            },
            Next::Idle => Next::Idle,
            Next::End => Next::End,
            Next::Error(error) => Next::Error(error),
        }
    }

    /// Sends one of the client's items on the stream; false when the stream is closed.
    pub fn send(&self, item: &S::Uplink) -> bool {
        let Some(opened) = &self.opened else { return false };
        serde_json::to_value(item).is_ok_and(|value| (opened.uplink)(value))
    }
}

impl<S: Stream> Drop for Follow<S> {
    fn drop(&mut self) {
        if let Some(opened) = self.opened.take() {
            (opened.close)();
        }
    }
}

/// A fresh request id for one command: the process, the moment and a counter, so retries reuse it and two
/// commands never share one.
#[must_use]
pub fn request_id() -> am_remote::RequestId {
    static NEXT: AtomicU64 = AtomicU64::new(0);
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_nanos());
    let n = NEXT.fetch_add(1, Ordering::Relaxed);
    am_remote::RequestId(format!("{}-{nanos:x}-{n}", std::process::id()))
}

fn invalid(name: &str, e: &serde_json::Error) -> WireError {
    WireError::new(ErrorCode::REQUEST_INVALID, format!("{name}: {e}"))
}
