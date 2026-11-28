//! The words the agent screen shows, English by default; an app with its own text tables overrides them.

/// Every label the view draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AgentTexts {
    /// The composer's placeholder while the session is idle.
    pub placeholder: String,
    /// The composer's placeholder while a turn runs.
    pub busy: String,
    /// The composer's placeholder while a question waits.
    pub answer: String,
    /// Thinking, folded.
    pub thinking: String,
    /// After a count of hidden lines.
    pub lines: String,
    /// The approval layer's title.
    pub approval: String,
    pub allow: String,
    pub deny: String,
    /// Under a question with options: how to choose one.
    pub choose: String,
    pub cancelled: String,
    pub failed: String,
    pub idle: String,
    pub working: String,
    pub waiting: String,
    pub ended: String,
    pub tokens: String,
}

impl Default for AgentTexts {
    fn default() -> AgentTexts {
        let s = |s: &str| s.to_string();
        AgentTexts {
            placeholder: s("type a message · / commands"),
            busy: s("the agent is working · Ctrl-c cancels"),
            answer: s("type your answer"),
            thinking: s("thinking"),
            lines: s("lines"),
            approval: s("Allow this tool call?"),
            allow: s("allow"),
            deny: s("deny"),
            choose: s("Alt-1…9 chooses · or type an answer"),
            cancelled: s("cancelled"),
            failed: s("failed"),
            idle: s("idle"),
            working: s("working"),
            waiting: s("waiting for you"),
            ended: s("ended"),
            tokens: s("tokens"),
        }
    }
}
