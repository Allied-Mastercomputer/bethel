//! The host side of the wire, with no transport: a [`Router`] that holds one handler per method and per stream and
//! answers calls by name, so a server (or an in-process client) dispatches JSON values without knowing the types.
//! Handlers are synchronous; a server runs them off its async threads.
//!
//! A command whose arguments carry a `request_id` is answered once: a call that repeats the same method and id gets
//! the first reply again, so a client may resend after a lost reply without the command running twice.

use crate::{doc, Catalog, ErrorCode, ErrorDoc, Kind, Method, Stream, WireError};
use serde::{de::DeserializeOwned, Serialize};
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet, HashMap, VecDeque};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

/// How many command replies the router keeps for repeated request ids.
const KEPT_REPLIES: usize = 1024;

/// The sending end of a [`Feed`]: the stream's handler keeps it and sends items as they come. Dropping it ends the
/// stream.
#[derive(Debug)]
pub struct Feeder<T> {
    tx: Sender<Result<T, WireError>>,
    left: Arc<AtomicBool>,
}

impl<T> Feeder<T> {
    /// Sends the stream's next item; false when the stream is closed and nobody reads any more.
    pub fn send(&self, item: T) -> bool {
        self.tx.send(Ok(item)).is_ok()
    }

    /// Whether the stream is closed and nobody reads any more: for a handler that looks for news and may have none to
    /// send for a long time.
    #[must_use]
    pub fn closed(&self) -> bool {
        self.left.load(Ordering::Relaxed)
    }

    /// Ends the stream with `error`.
    pub fn fail(self, error: WireError) {
        let _ = self.tx.send(Err(error));
    }
}

impl<T> Clone for Feeder<T> {
    fn clone(&self) -> Feeder<T> {
        Feeder { tx: self.tx.clone(), left: Arc::clone(&self.left) }
    }
}

/// The items of one open stream, in order, beginning with its snapshot. It ends when every [`Feeder`] is dropped,
/// or with an error.
#[derive(Debug)]
pub struct Feed<T> {
    rx: Receiver<Result<T, WireError>>,
    reader: Reader,
}

/// Tells the feeders of a stream when its reader is gone.
#[derive(Debug)]
struct Reader(Arc<AtomicBool>);

impl Drop for Reader {
    fn drop(&mut self) {
        self.0.store(true, Ordering::Relaxed);
    }
}

/// What a [`Feed`] gives next.
#[derive(Debug, Clone, PartialEq)]
pub enum Next<T> {
    /// The stream's next item.
    Item(T),
    /// No item came within the wait; the stream is still open.
    Idle,
    /// The stream is over.
    End,
    /// The stream failed and is over.
    Error(WireError),
}

impl<T> Feed<T> {
    /// A stream that starts with `snapshot`, and the feeder for the items after it.
    pub fn start(snapshot: T) -> (Feeder<T>, Feed<T>) {
        let (tx, rx) = mpsc::channel();
        let left = Arc::new(AtomicBool::new(false));
        let feeder = Feeder { tx, left: Arc::clone(&left) };
        feeder.send(snapshot);
        (feeder, Feed { rx, reader: Reader(left) })
    }

    /// The next item, waiting at most `wait`.
    #[must_use]
    pub fn next(&self, wait: Duration) -> Next<T> {
        match self.rx.recv_timeout(wait) {
            Ok(Ok(item)) => Next::Item(item),
            Ok(Err(error)) => Next::Error(error),
            Err(RecvTimeoutError::Timeout) => Next::Idle,
            Err(RecvTimeoutError::Disconnected) => Next::End,
        }
    }
}

/// What the client sends on an open stream, typed for the stream's handler. [`Uplinks::recv`] gives none once the
/// client ends its feed or closes the stream.
#[derive(Debug)]
pub struct Uplinks<U> {
    rx: Receiver<Value>,
    _item: std::marker::PhantomData<fn() -> U>,
}

impl<U: DeserializeOwned> Uplinks<U> {
    /// The client's next item, waiting for it; none when the client sends no more. An item that does not fit the
    /// stream's uplink type is an error.
    #[must_use]
    pub fn recv(&self) -> Option<Result<U, WireError>> {
        self.rx.recv().ok().map(|value| decode(value))
    }

    /// The client's next item if one is waiting now.
    #[must_use]
    pub fn try_recv(&self) -> Option<Result<U, WireError>> {
        self.rx.try_recv().ok().map(|value| decode(value))
    }
}

/// A stream the router opened: its items as JSON values, and where the client's uplink items go. Dropping
/// `uplink` tells the handler the client sends no more; dropping `items` closes the stream.
#[derive(Debug)]
pub struct Opened {
    pub items: Feed<Value>,
    pub uplink: Sender<Value>,
}

type MethodFn = dyn Fn(Value) -> Result<Value, WireError> + Send + Sync;
type StreamFn = dyn Fn(Value, Receiver<Value>) -> Result<Feed<Value>, WireError> + Send + Sync;

struct MethodEntry {
    kind: Kind,
    errors: &'static [ErrorDoc],
    run: Arc<MethodFn>,
}

struct StreamEntry {
    errors: &'static [ErrorDoc],
    run: Arc<StreamFn>,
}

/// The handlers of an API, by method and stream name, for the names of one [`Catalog`]. A name the catalog lists
/// but no handler serves answers [`ErrorCode::METHOD_UNAVAILABLE`]; a name the catalog does not list answers
/// [`ErrorCode::METHOD_UNKNOWN`].
pub struct Router {
    listed: BTreeSet<&'static str>,
    methods: BTreeMap<&'static str, MethodEntry>,
    streams: BTreeMap<&'static str, StreamEntry>,
    replies: Mutex<Replies>,
    strict: bool,
}

impl std::fmt::Debug for Router {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Router")
            .field("methods", &self.methods.keys().collect::<Vec<_>>())
            .field("streams", &self.streams.keys().collect::<Vec<_>>())
            .finish_non_exhaustive()
    }
}

impl Router {
    /// A router with no handlers for the methods and streams of `catalog`.
    #[must_use]
    pub fn new(catalog: &Catalog) -> Router {
        let listed = catalog.methods().map(|m| m.name).chain(catalog.streams().map(|s| s.name)).collect();
        Router {
            listed,
            methods: BTreeMap::new(),
            streams: BTreeMap::new(),
            replies: Mutex::new(Replies::default()),
            strict: false,
        }
    }

    /// The same router for a test: an error a handler answers with that its method does not list
    /// ([`Method::ERRORS`]) is a panic, so the documented errors stay the ones a client meets.
    #[must_use]
    pub fn strict(mut self) -> Router {
        self.strict = true;
        self
    }

    fn told<T>(&self, name: &str, errors: &[ErrorDoc], reply: Result<T, WireError>) -> Result<T, WireError> {
        if let (true, Err(error)) = (self.strict, &reply) {
            assert!(doc::lists(errors, error), "{name} answered {}, which it does not list: {error}", error.code);
        }
        reply
    }

    /// The router with `handler` serving method `M`.
    ///
    /// # Panics
    /// The catalog does not list `M`, or a handler already serves it.
    #[must_use]
    pub fn on<M: Method>(
        mut self,
        handler: impl Fn(M::Params) -> Result<M::Result, WireError> + Send + Sync + 'static,
    ) -> Router {
        self.claim(M::NAME);
        let run = move |args: Value| -> Result<Value, WireError> {
            let params = serde_json::from_value::<M::Params>(args).map_err(|e| invalid(M::NAME, &e))?;
            encode(handler(params)?)
        };
        self.methods.insert(M::NAME, MethodEntry { kind: M::KIND, errors: M::ERRORS, run: Arc::new(run) });
        self
    }

    /// The router with `handler` serving stream `S`. The handler returns the stream's feed, started with its
    /// snapshot ([`Feed::start`]), and reads the client's items from its [`Uplinks`].
    ///
    /// # Panics
    /// The catalog does not list `S`, or a handler already serves it.
    #[must_use]
    pub fn feed<S>(
        mut self,
        handler: impl Fn(S::Params, Uplinks<S::Uplink>) -> Result<Feed<S::Item>, WireError> + Send + Sync + 'static,
    ) -> Router
    where
        S: Stream,
        S::Item: Send,
    {
        self.claim(S::NAME);
        let run = move |params: Value, uplink: Receiver<Value>| -> Result<Feed<Value>, WireError> {
            let params = serde_json::from_value::<S::Params>(params).map_err(|e| invalid(S::NAME, &e))?;
            let typed = handler(params, Uplinks { rx: uplink, _item: std::marker::PhantomData })?;
            Ok(relay(typed))
        };
        self.streams.insert(S::NAME, StreamEntry { errors: S::ERRORS, run: Arc::new(run) });
        self
    }

    /// Calls method `name` with `args` and gives its result as a JSON value.
    pub fn call(&self, name: &str, args: Value) -> Result<Value, WireError> {
        let Some(entry) = self.methods.get(name) else {
            return Err(self.missing(name));
        };
        let key = match entry.kind {
            Kind::Command { .. } => {
                args.get("request_id").and_then(Value::as_str).map(|id| (name.to_owned(), id.to_owned()))
            }
            Kind::Query => None,
        };
        if let Some(key) = &key {
            if let Some(reply) = self.lock().get(key) {
                return reply;
            }
        }
        let reply = self.told(name, entry.errors, (entry.run)(args));
        if let Some(key) = key {
            self.lock().keep(key, reply.clone());
        }
        reply
    }

    /// Opens stream `name` with `params`.
    pub fn open(&self, name: &str, params: Value) -> Result<Opened, WireError> {
        let Some(entry) = self.streams.get(name) else {
            return Err(self.missing(name));
        };
        let (uplink, rx) = mpsc::channel();
        let items = self.told(name, entry.errors, (entry.run)(params, rx))?;
        Ok(Opened { items, uplink })
    }

    /// Whether a handler serves `name`.
    #[must_use]
    pub fn serves(&self, name: &str) -> bool {
        self.methods.contains_key(name) || self.streams.contains_key(name)
    }

    /// The catalog's names no handler serves, in name order.
    #[must_use]
    pub fn unavailable(&self) -> Vec<&'static str> {
        self.listed.iter().copied().filter(|name| !self.serves(name)).collect()
    }

    fn claim(&self, name: &'static str) {
        assert!(self.listed.contains(name), "the catalog does not list {name}");
        assert!(!self.serves(name), "a handler already serves {name}");
    }

    fn missing(&self, name: &str) -> WireError {
        if self.listed.contains(name) {
            WireError::new(ErrorCode::METHOD_UNAVAILABLE, format!("{name} is not served by this host yet"))
        } else {
            WireError::new(ErrorCode::METHOD_UNKNOWN, format!("no method or stream is named {name}"))
        }
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, Replies> {
        self.replies.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

/// The replies of recent commands by method and request id, the oldest dropped first.
#[derive(Default)]
struct Replies {
    by_key: HashMap<(String, String), Result<Value, WireError>>,
    order: VecDeque<(String, String)>,
}

impl Replies {
    fn get(&self, key: &(String, String)) -> Option<Result<Value, WireError>> {
        self.by_key.get(key).cloned()
    }

    fn keep(&mut self, key: (String, String), reply: Result<Value, WireError>) {
        if self.by_key.insert(key.clone(), reply).is_none() {
            self.order.push_back(key);
        }
        while self.order.len() > KEPT_REPLIES {
            if let Some(old) = self.order.pop_front() {
                self.by_key.remove(&old);
            }
        }
    }
}

/// A typed feed turned into a feed of JSON values, by a thread that ends with it.
fn relay<T: Serialize + Send + 'static>(typed: Feed<T>) -> Feed<Value> {
    let (tx, rx) = mpsc::channel();
    let Feed { rx: items, reader } = typed;
    std::thread::spawn(move || {
        for item in items {
            let item = item.and_then(encode);
            let failed = item.is_err();
            if tx.send(item).is_err() || failed {
                break;
            }
        }
    });
    Feed { rx, reader }
}

fn encode<T: Serialize>(value: T) -> Result<Value, WireError> {
    serde_json::to_value(value)
        .map_err(|e| WireError::new(ErrorCode::INTERNAL, format!("the host cannot write its reply: {e}")))
}

fn decode<U: DeserializeOwned>(value: Value) -> Result<U, WireError> {
    serde_json::from_value(value)
        .map_err(|e| WireError::new(ErrorCode::REQUEST_INVALID, format!("the stream item does not fit: {e}")))
}

fn invalid(name: &str, error: &serde_json::Error) -> WireError {
    WireError::new(ErrorCode::REQUEST_INVALID, format!("the arguments of {name} do not fit: {error}"))
}
