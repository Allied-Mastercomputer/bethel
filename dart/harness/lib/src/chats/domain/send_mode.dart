/// What happens with a prompt that is sent while the agent works.
enum SendMode {
  /// The agent reads it at its next step.
  steer,

  /// The turn stops, and the prompt comes next.
  interrupt,

  /// It is sent after the turn.
  queue,
}
