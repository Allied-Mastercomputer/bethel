//! The frames of the stream multiplexer. One connection carries many streams; each is one call of a [`Stream`]
//! method that yields items in order. The client opens a stream, may feed it, ends its feed or cancels it; the host
//! sends the stream's items, numbered, and then an end or an error.
//!
//! [`Stream`]: crate::Stream

use crate::WireError;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

/// A stream on one connection, numbered by the client that opens it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct StreamId(pub u64);

/// An item's place in its stream: [`Seq::FIRST`] for the first item, which is the stream's snapshot, then one more
/// per item with no gaps, so a client that sees a gap knows it missed items.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct Seq(pub u64);

impl Seq {
    /// The place of a stream's first item.
    pub const FIRST: Seq = Seq(1);

    /// The place of the item after this one.
    #[must_use]
    pub const fn next(self) -> Seq {
        Seq(self.0 + 1)
    }
}

/// A frame from the client: `P` is the params of the stream's method, `U` its uplink item.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "Up_for_{P}_and_{U}")]
#[non_exhaustive]
pub enum Up<P, U> {
    /// Start `stream` as a call of `method`. With `after`, the host resumes after that item; without it, the
    /// stream starts from a new snapshot.
    Open {
        stream: StreamId,
        method: String,
        params: P,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        #[cfg_attr(feature = "ts", ts(optional))]
        after: Option<Seq>,
    },
    /// An item for the stream's method to read.
    Item { stream: StreamId, value: U },
    /// The client sends no more items; the stream's own items keep coming.
    End { stream: StreamId },
    /// Stop the stream; the host sends nothing more for it.
    Cancel { stream: StreamId },
}

/// A frame from the host: `T` is the item of the stream's method.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(tag = "type", rename_all = "snake_case")]
#[schemars(rename = "Down_for_{T}")]
#[non_exhaustive]
pub enum Down<T> {
    /// The stream's next item.
    Item { stream: StreamId, seq: Seq, value: T },
    /// The stream is over.
    End { stream: StreamId },
    /// The stream failed and is over.
    Error { stream: StreamId, error: WireError },
}
