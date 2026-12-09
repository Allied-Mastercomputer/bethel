//! Example calls of the methods and scripted runs of the streams: the fixtures clients and mock hosts test against.
//! They are Rust values of the methods' own types, so every fixture fits its method.

use crate::{Method, Outcome, Seq, Stream, WireError};
use serde::{Deserialize, Serialize};

/// One named call with the outcome a host gives it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Example<P, R> {
    pub name: String,
    pub args: P,
    pub result: Outcome<R>,
}

impl<P, R> Example<P, R> {
    /// A call that succeeds with `result`.
    pub fn ok(name: impl Into<String>, args: P, result: R) -> Example<P, R> {
        Example { name: name.into(), args, result: Outcome::Ok(result) }
    }

    /// A call that fails with `error`.
    pub fn error(name: impl Into<String>, args: P, error: WireError) -> Example<P, R> {
        Example { name: name.into(), args, result: Outcome::Error(error) }
    }
}

/// The example calls of a method. The first answers a mock call whose arguments match no example.
pub trait Examples: Method {
    fn examples() -> Vec<Example<Self::Params, Self::Result>>;
}

/// An item with its place in the stream.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Sequenced<T> {
    pub seq: Seq,
    pub value: T,
}

/// How a scripted stream ends after its last item.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Ending {
    /// The stream stays open.
    Open,
    /// The host ends the stream.
    End,
    /// The stream fails.
    Error { error: WireError },
}

/// One named run of a stream: its params, the items the host sends in order (the first is the snapshot) and how
/// the run ends.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct Script<P, T> {
    pub name: String,
    pub params: P,
    pub items: Vec<Sequenced<T>>,
    pub ending: Ending,
}

impl<P, T> Script<P, T> {
    /// A run that sends `items`, numbered from [`Seq::FIRST`], and stays open.
    pub fn new(name: impl Into<String>, params: P, items: impl IntoIterator<Item = T>) -> Script<P, T> {
        let items = items
            .into_iter()
            .scan(Seq::FIRST, |seq, value| {
                let item = Sequenced { seq: *seq, value };
                *seq = seq.next();
                Some(item)
            })
            .collect();
        Script { name: name.into(), params, items, ending: Ending::Open }
    }

    /// The same run ending with `ending`.
    #[must_use]
    pub fn ending(mut self, ending: Ending) -> Script<P, T> {
        self.ending = ending;
        self
    }
}

/// The scripted runs of a stream.
pub trait Scripts: Stream {
    fn scripts() -> Vec<Script<Self::Params, Self::Item>>;
}

/// The fixture file of a method: its name and its examples.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct MethodFixture<P, R> {
    pub method: String,
    pub examples: Vec<Example<P, R>>,
}

/// The fixture file of a stream: its name and its scripted runs.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
pub struct StreamFixture<P, T> {
    pub stream: String,
    pub scripts: Vec<Script<P, T>>,
}
