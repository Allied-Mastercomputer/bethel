//! The in-process transport: calls go straight to the host's router.

use crate::{Opened, Transport};
use am_remote::host::Router;
use am_remote::WireError;
use serde_json::Value;
use std::sync::{Arc, Mutex, PoisonError};

pub(crate) struct Local {
    router: Arc<Router>,
}

impl Local {
    pub(crate) fn new(router: Arc<Router>) -> Local {
        Local { router }
    }
}

impl Transport for Local {
    fn call(&self, name: &str, args: Value) -> Result<Value, WireError> {
        self.router.call(name, args)
    }

    fn open(&self, name: &str, params: Value) -> Result<Opened, WireError> {
        let opened = self.router.open(name, params)?;
        let uplink = Arc::new(Mutex::new(Some(opened.uplink)));
        let send = Arc::clone(&uplink);
        Ok(Opened {
            items: opened.items,
            uplink: Box::new(move |value| {
                send.lock().unwrap_or_else(PoisonError::into_inner).as_ref().is_some_and(|tx| tx.send(value).is_ok())
            }),
            close: Box::new(move || {
                uplink.lock().unwrap_or_else(PoisonError::into_inner).take();
            }),
        })
    }
}
