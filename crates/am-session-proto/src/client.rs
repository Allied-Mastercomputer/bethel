//! The port a frontend reaches sessions through. Each harness implements it for its own core: in process now, over a
//! network later, with no change to the frontend.

use crate::{SessionEvent, SessionId, SessionInfo, SessionInput};
use std::sync::mpsc::{Receiver, Sender};

/// One client's hold on a session: the session's events (the handshake and the events so far first) and a sender
/// for its input. Dropping the receiver detaches as well.
#[derive(Debug)]
pub struct Attachment {
    pub info: SessionInfo,
    pub events: Receiver<SessionEvent>,
    pub input: Sender<SessionInput>,
}

/// Why a client could not reach a session.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[non_exhaustive]
pub enum ClientError {
    #[error("no session named {0}")]
    Unknown(SessionId),
    #[error("the session host speaks protocol {theirs}; this client speaks {ours}")]
    Protocol { ours: u32, theirs: u32 },
    #[error("the session host is gone")]
    Gone,
}

/// Sessions as a frontend sees them.
pub trait SessionClient {
    /// The sessions the host holds.
    ///
    /// # Errors
    /// The host cannot be reached.
    fn list(&self) -> Result<Vec<SessionInfo>, ClientError>;

    /// A new idle session titled `title`.
    ///
    /// # Errors
    /// The host cannot be reached.
    fn open(&mut self, title: &str) -> Result<SessionId, ClientError>;

    /// Subscribe to session `id`.
    ///
    /// # Errors
    /// No such session, or the host speaks another protocol.
    fn attach(&mut self, id: &SessionId) -> Result<Attachment, ClientError>;

    /// Stop this client's subscriptions to session `id`; the session runs on.
    fn detach(&mut self, id: &SessionId);
}
