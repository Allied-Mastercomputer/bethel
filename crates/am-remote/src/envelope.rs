//! One unary call: the request a client posts and the reply it gets back.

use crate::WireError;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

/// The id a client gives a call, which its reply carries back.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(transparent)]
pub struct RpcId(pub String);

/// A call of one method: its id and its arguments.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[schemars(rename = "Request_for_{P}")]
pub struct Request<P> {
    pub rpc_id: RpcId,
    pub args: P,
}

/// The answer to the [`Request`] with the same `rpc_id`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[schemars(rename = "Reply_for_{R}")]
pub struct Reply<R> {
    pub rpc_id: RpcId,
    pub result: Outcome<R>,
}

/// What a call came to: `{"ok": result}` or `{"error": error}`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[cfg_attr(feature = "ts", derive(ts_rs::TS))]
#[serde(rename_all = "snake_case")]
#[schemars(rename = "Outcome_for_{R}")]
pub enum Outcome<R> {
    Ok(R),
    Error(WireError),
}

impl<R> Outcome<R> {
    /// The outcome as a [`Result`].
    pub fn into_result(self) -> Result<R, WireError> {
        match self {
            Outcome::Ok(result) => Ok(result),
            Outcome::Error(error) => Err(error),
        }
    }
}

impl<R> From<Result<R, WireError>> for Outcome<R> {
    fn from(result: Result<R, WireError>) -> Outcome<R> {
        match result {
            Ok(result) => Outcome::Ok(result),
            Err(error) => Outcome::Error(error),
        }
    }
}
