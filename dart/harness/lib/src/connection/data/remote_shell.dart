/// [text] as one word of a POSIX shell.
String shellWord(String text) => "'${text.replaceAll("'", r"'\''")}'";

/// [script] run by `sh`, whatever shell the person uses.
String inSh(String script) => 'sh -c ${shellWord(script)}';

/// [script] run by the person's own login shell, so that the programs of their
/// profile are found.
String inLoginShell(String script) =>
    inSh('exec "\${SHELL:-sh}" -lc ${shellWord(script)}');
