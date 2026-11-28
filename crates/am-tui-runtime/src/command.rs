//! The command registry: one row per command serves the command line (`:` and `/`), the palette, completion and
//! the help, so they cannot drift apart. A command turns its arguments into the app's action; whether that action
//! needs a confirm is the app's one rule ([`crate::App::confirm`]), the same for a key and a command.

use std::fmt;

/// One command.
#[derive(Debug, Clone, Copy)]
pub struct CommandSpec<A> {
    pub name: &'static str,
    pub aliases: &'static [&'static str],
    /// The arguments as the help shows them (`<theme>`, `[n]`), empty for none.
    pub usage: &'static str,
    pub help: &'static str,
    /// The arguments (trimmed, maybe empty) to an action; `None` when they do not fit `usage`.
    pub parse: fn(&str) -> Option<A>,
    /// Candidates for the argument being typed.
    pub complete: Option<fn(&str) -> Vec<String>>,
}

/// A command line that does not run.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CommandError {
    Empty,
    Unknown {
        name: String,
        near: Option<&'static str>,
    },
    Args {
        name: &'static str,
        usage: &'static str,
    },
    /// A name or alias registered twice.
    Taken(&'static str),
}

impl fmt::Display for CommandError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CommandError::Empty => f.write_str("no command"),
            CommandError::Unknown { name, near: Some(near) } => {
                write!(f, "unknown command {name}; did you mean {near}?")
            }
            CommandError::Unknown { name, near: None } => write!(f, "unknown command {name}"),
            CommandError::Args { name, usage } => write!(f, "usage: {name} {usage}"),
            CommandError::Taken(name) => write!(f, "command {name} is registered twice"),
        }
    }
}

impl std::error::Error for CommandError {}

/// The app's commands.
#[derive(Debug, Clone)]
pub struct Commands<A> {
    specs: Vec<CommandSpec<A>>,
}

impl<A> Default for Commands<A> {
    fn default() -> Commands<A> {
        Commands { specs: Vec::new() }
    }
}

impl<A> Commands<A> {
    #[must_use]
    pub fn new() -> Commands<A> {
        Commands::default()
    }

    fn names(spec: &CommandSpec<A>) -> impl Iterator<Item = &'static str> + '_ {
        std::iter::once(spec.name).chain(spec.aliases.iter().copied())
    }

    /// Add `spec`; a name or alias already taken is an error.
    pub fn add(&mut self, spec: CommandSpec<A>) -> Result<(), CommandError> {
        for n in Commands::names(&spec) {
            if self.find(n).is_some() {
                return Err(CommandError::Taken(n));
            }
        }
        self.specs.push(spec);
        Ok(())
    }

    /// Many at once, as a table.
    pub fn extend(&mut self, specs: &[CommandSpec<A>]) -> Result<(), CommandError>
    where
        A: Clone,
    {
        specs.iter().try_for_each(|s| self.add(s.clone()))
    }

    #[must_use]
    pub fn find(&self, name: &str) -> Option<&CommandSpec<A>> {
        self.specs.iter().find(|s| Commands::names(s).any(|n| n == name))
    }

    /// Every command, in the order added.
    #[must_use]
    pub fn specs(&self) -> &[CommandSpec<A>] {
        &self.specs
    }

    /// A command line (a leading `:` or `/` is dropped) to its action.
    pub fn resolve(&self, line: &str) -> Result<A, CommandError> {
        let line = line.trim();
        let line = line.strip_prefix([':', '/']).unwrap_or(line).trim_start();
        let (name, args) = line.split_once(char::is_whitespace).unwrap_or((line, ""));
        if name.is_empty() {
            return Err(CommandError::Empty);
        }
        let Some(spec) = self.find(name) else {
            return Err(CommandError::Unknown { name: name.to_string(), near: self.near(name) });
        };
        (spec.parse)(args.trim()).ok_or(CommandError::Args { name: spec.name, usage: spec.usage })
    }

    /// The commands whose name starts with the typed name, while no argument is typed yet.
    #[must_use]
    pub fn complete(&self, line: &str) -> Vec<&CommandSpec<A>> {
        let line = line.trim_start();
        let typed = line.strip_prefix([':', '/']).unwrap_or(line);
        if typed.contains(char::is_whitespace) {
            return Vec::new();
        }
        self.specs.iter().filter(|s| s.name.starts_with(typed)).collect()
    }

    /// Candidates for the argument being typed after a known command.
    #[must_use]
    pub fn complete_args(&self, line: &str) -> Vec<String> {
        let line = line.trim_start();
        let typed = line.strip_prefix([':', '/']).unwrap_or(line);
        let Some((name, arg)) = typed.split_once(char::is_whitespace) else { return Vec::new() };
        self.find(name).and_then(|s| s.complete).map_or_else(Vec::new, |f| f(arg.trim_start()))
    }

    fn near(&self, name: &str) -> Option<&'static str> {
        self.specs
            .iter()
            .flat_map(Commands::names)
            .map(|n| (distance(n, name), n))
            .filter(|(d, _)| *d <= 2)
            .min_by_key(|(d, _)| *d)
            .map(|(_, n)| n)
    }
}

/// Edits between two words (Levenshtein), for "did you mean".
fn distance(a: &str, b: &str) -> usize {
    let b: Vec<char> = b.chars().collect();
    let mut row: Vec<usize> = (0..=b.len()).collect();
    for (i, ca) in a.chars().enumerate() {
        let mut prev = row[0];
        row[0] = i + 1;
        for (j, cb) in b.iter().enumerate() {
            let next = (row[j + 1] + 1).min(row[j] + 1).min(prev + usize::from(ca != *cb));
            prev = row[j + 1];
            row[j + 1] = next;
        }
    }
    row[b.len()]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Debug, Clone, PartialEq, Eq)]
    enum Act {
        Quit,
        Theme(String),
        Goto(u32),
    }

    fn themes(prefix: &str) -> Vec<String> {
        ["neutral", "nyx-ink"].iter().filter(|t| t.starts_with(prefix)).map(ToString::to_string).collect()
    }

    const SPECS: &[CommandSpec<Act>] = &[
        CommandSpec {
            name: "quit",
            aliases: &["q"],
            usage: "",
            help: "quit",
            parse: |a| a.is_empty().then_some(Act::Quit),
            complete: None,
        },
        CommandSpec {
            name: "theme",
            aliases: &[],
            usage: "<name>",
            help: "switch the theme",
            parse: |a| (!a.is_empty()).then(|| Act::Theme(a.to_string())),
            complete: Some(themes),
        },
        CommandSpec {
            name: "goto",
            aliases: &["g"],
            usage: "<n>",
            help: "go to",
            parse: |a| a.parse().ok().map(Act::Goto),
            complete: None,
        },
    ];

    fn commands() -> Commands<Act> {
        let mut c = Commands::new();
        c.extend(SPECS).unwrap();
        c
    }

    #[test]
    fn a_line_resolves_to_its_action() {
        let c = commands();
        assert_eq!(c.resolve(":q"), Ok(Act::Quit));
        assert_eq!(c.resolve("/theme  nyx-ink "), Ok(Act::Theme("nyx-ink".into())));
        assert_eq!(c.resolve("g 12"), Ok(Act::Goto(12)));
        assert_eq!(c.resolve(":"), Err(CommandError::Empty));
        assert_eq!(c.resolve("goto x"), Err(CommandError::Args { name: "goto", usage: "<n>" }));
        assert_eq!(c.resolve(":thme a"), Err(CommandError::Unknown { name: "thme".into(), near: Some("theme") }));
        assert_eq!(c.resolve(":zzzzzz"), Err(CommandError::Unknown { name: "zzzzzz".into(), near: None }));
    }

    #[test]
    fn completion_lists_names_then_arguments() {
        let c = commands();
        let names: Vec<&str> = c.complete(":g").iter().map(|s| s.name).collect();
        assert_eq!(names, vec!["goto"]);
        assert_eq!(c.complete(":").len(), 3);
        assert!(c.complete(":theme n").is_empty());
        assert_eq!(c.complete_args(":theme n"), vec!["neutral", "nyx-ink"]);
        assert_eq!(c.complete_args(":theme nyx"), vec!["nyx-ink"]);
        assert_eq!(c.complete_args(":quit x"), Vec::<String>::new());
    }

    #[test]
    fn a_name_twice_is_refused() {
        let mut c = commands();
        let again = CommandSpec {
            name: "exit",
            aliases: &["q"],
            usage: "",
            help: "",
            parse: |_| Some(Act::Quit),
            complete: None,
        };
        assert_eq!(c.add(again), Err(CommandError::Taken("q")));
    }
}
