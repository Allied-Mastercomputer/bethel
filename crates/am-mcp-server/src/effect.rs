//! What a tool does at its strongest, and the MCP tool annotations that say it.

use serde_json::{json, Map, Value};

/// What a tool does to its workspace at its strongest.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Effect {
    /// Reads only.
    Reads,
    /// Writes new files or records only.
    Adds,
    /// Changes or removes existing files or processes.
    Overwrites {
        /// Whether calling it again with the same arguments changes nothing more.
        idempotent: bool,
    },
    /// Calls a model, so it costs tokens.
    Spends {
        /// Whether it also changes existing files.
        destructive: bool,
    },
}

impl Effect {
    /// The MCP tool annotations of the effect; hints equal to the specification's defaults are left out.
    #[must_use]
    pub fn annotations(self) -> Map<String, Value> {
        let hints = match self {
            Self::Reads => json!({"readOnlyHint": true, "openWorldHint": false}),
            Self::Adds => json!({"destructiveHint": false, "openWorldHint": false}),
            Self::Overwrites { idempotent: true } => json!({"idempotentHint": true, "openWorldHint": false}),
            Self::Overwrites { idempotent: false } => json!({"openWorldHint": false}),
            Self::Spends { destructive: false } => json!({"destructiveHint": false}),
            Self::Spends { destructive: true } => json!({}),
        };
        match hints {
            Value::Object(map) => map,
            _ => Map::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hints_leave_out_the_defaults() {
        assert_eq!(Value::Object(Effect::Reads.annotations()), json!({"readOnlyHint": true, "openWorldHint": false}));
        assert_eq!(
            Value::Object(Effect::Overwrites { idempotent: true }.annotations()),
            json!({"idempotentHint": true, "openWorldHint": false})
        );
        assert!(Effect::Spends { destructive: true }.annotations().is_empty());
        assert_eq!(
            Value::Object(Effect::Spends { destructive: false }.annotations()),
            json!({"destructiveHint": false})
        );
    }
}
