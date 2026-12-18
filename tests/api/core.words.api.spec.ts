// The kit reads a command a tool names with wordsOf, and a refused line is "no plain call of one
// program" in conformance. No public call hands the kit a line by itself, so this test takes
// wordsOf and lineOf from #core, with which adx reads and writes the command of a step, and from
// #steps stepAnswer, which writes out a step written by hand for the call.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { $try } from '@honeyglass/utils/ts';
import { Issue, issueAnswer, lineOf, optionWords, Refused, wordsOf } from '#core';
import { stepAnswer } from '#steps';

test('a line that runs more or other than one call of a program is no plain call', () => {
  const lines = [
    'hello x | cat',
    'hello x; hello y',
    'hello x && hello y',
    'hello x &',
    'hello x > out',
    'hello *',
    'hello a?',
    'hello $(date)',
    'hello `date`',
    'hello $HOME',
    'hello "$HOME"',
    "hello $'a'",
    'hello {a,b}',
    'hello ~/x',
    // bash expands a ~ after = and :, so no word holds one outside quotes
    'hello a=~',
    'hello --x=~',
    'hello x:~',
    'hello a=b:~',
    'hello a#b~c',
    // only the signs adx writes bare stand outside quotes, anywhere in a word: zsh with
    // extendedglob expands x#y
    'hello greet x#y',
    'hello a^b',
    'hello a!b',
    'hello a]b',
    // zsh expands a leading = to the path of a program, and ^ under extendedglob negates a glob
    'hello =ls',
    '=hello x',
    'hello ^x',
    'X=1 hello',
    '! hello',
    'time hello',
    'if true; then hello; fi',
    'hello "open',
    '',
    '   ',
  ];
  for (const line of lines) assert.equal(wordsOf(line), undefined, JSON.stringify(line));
});

test('anything before or after the command, a comment or a blank line among it, is no plain call', () => {
  const lines = ['hello x # c', '# c\nhello x', '\nhello x', 'hello x\n', 'hello x\n# c'];
  for (const line of lines) assert.equal(wordsOf(line), undefined, JSON.stringify(line));
});

test('a line whose words differ between shells is no plain call', () => {
  // a backslash at the end: dash and bash 5 keep it, bash 3.2 and zsh drop it
  const lines = [
    'hello x\\',
    'hello x\\\\\\',
    'hello x a\rb',
    'hello x\r',
    'hello \x01',
    'hello\x7f',
  ];
  for (const line of lines) assert.equal(wordsOf(line), undefined, JSON.stringify(line));
});

test('a plain call is split as sh splits it', () => {
  assert.deepEqual(wordsOf("  hello greet --name 'Ada O'\\''Hara'  "), [
    'hello',
    'greet',
    '--name',
    "Ada O'Hara",
  ]);
  assert.deepEqual(wordsOf("hello \"C:\\path\\x\" C:\\\\p 'a#b' --name='~c' x\\\\ \\~d"), [
    'hello',
    'C:\\path\\x',
    'C:\\p',
    'a#b',
    '--name=~c',
    'x\\',
    '~d',
  ]);
  assert.deepEqual(wordsOf('hello ex\\\nact\t"a\rb"'), ['hello', 'exact', 'a\rb']);
});

test('every line adx writes for a step reads back as its words', () => {
  const values = ["Ada O'Hara", 'a b', '', 'a\rb', 'a\nb', '\x01', '*', '~x', '#x', '{a,b}'];
  const more = ['$x', '`x`', '=x', '!x', 'C:\\p', 'ü', 'a|b', '--opt=-x'];
  for (const value of [...values, ...more]) {
    const words = ['hello', 'greet', ...optionWords('name', value)];
    assert.deepEqual(wordsOf(lineOf(words)), words, JSON.stringify(value));
  }
  assert.deepEqual(optionWords('name', '-x'), ['--name=-x']);
});

test("a word with a character that does not show goes in $'...' with its bytes, and reads back", () => {
  // each byte as three octal digits, which bash, zsh and ksh 93 read alike
  const hidden: [string, string][] = [
    ['bidi\u202eevil', "$'bidi\\342\\200\\256evil'"],
    ['zero\u200bwidth', "$'zero\\342\\200\\213width'"],
    ['line\nbreak', "$'line\\012break'"],
    ['esc\x1bx', "$'esc\\033x'"],
    ['tab\tx', "$'tab\\011x'"],
    ['no\u00a0break', "$'no\\302\\240break'"],
    // a mark Unicode marks to ignore: the combining grapheme joiner
    ['e\u034f', "$'e\\315\\217'"],
    // an astral character that does not show: a tag, four bytes
    ['tag\u{e0041}', "$'tag\\363\\240\\201\\201'"],
    ["it's\\\n", "$'it\\'s\\\\\\012'"],
  ];
  for (const [value, word] of hidden) {
    assert.equal(lineOf(['hello', value]), `hello ${word}`, JSON.stringify(value));
    assert.deepEqual(wordsOf(lineOf(['hello', value])), ['hello', value], JSON.stringify(value));
  }
  // a lone surrogate has no bytes: it goes as U+FFFD, which shows, as a shell passes it
  assert.equal(lineOf(['hello', 'a\ud800b']), "hello 'a�b'");
  assert.deepEqual(wordsOf(lineOf(['hello', 'a\ud800b'])), ['hello', 'a�b']);
  // the four Hangul fillers are letters that show as nothing, so they go as bytes
  const fillers = ['\u115f', '\u1160', '\u3164', '\uffa0'];
  for (const filler of fillers) assert.ok(lineOf(['hello', filler]).startsWith("hello $'\\3"));
  // letters, numbers, punctuation, symbols and the plain space show, in any script
  assert.equal(lineOf(['hello', 'Zoë 7 – €, 東京!']), "hello 'Zoë 7 – €, 東京!'");
});

test('a combining mark and every number show, so a value keeps its accents and vowel signs', () => {
  const shown = [
    // Jürgen.png with a decomposed ü, as macOS writes file names
    'Ju\u0308rgen.png',
    // Hindi in Devanagari: two vowel signs and a virama
    '\u0939\u093f\u0928\u094d\u0926\u0940',
    '\u00bd',
    '\u00b2',
    '\u2163',
  ];
  for (const value of shown) {
    assert.equal(lineOf(['hello', value]), `hello '${value}'`, JSON.stringify(value));
    assert.deepEqual(wordsOf(lineOf(['hello', value])), ['hello', value], JSON.stringify(value));
  }
  // the reader takes only what quoted() writes: the bytes form of a value that shows is none
  assert.equal(wordsOf("hello $'Ju\\314\\210rgen.png'"), undefined);
});

test("a word in $'...' is a plain call only in the form adx writes", () => {
  const lines = [
    "hello $'a'",
    "hello $'\\x41'",
    "hello $'\\e'",
    "hello x$'\\012'",
    "hello $'\\12'",
  ];
  for (const line of lines) assert.equal(wordsOf(line), undefined, JSON.stringify(line));
});

test('a step written by hand goes out as written, or written again when a character does not show, through stepAnswer and through issueAnswer alone', async () => {
  const context = {
    tool: 'hello',
    input: {},
    global: [],
    directories: [],
    knowsSchema: () => false,
  };
  const shown = { description: 'greets', command: 'hello greet --name "Ada"' };
  assert.equal((await stepAnswer(shown, context)).command, 'hello greet --name "Ada"');
  const hidden = { description: 'greets', command: "hello greet --name 'bidi\u202eevil'" };
  assert.equal(
    (await stepAnswer(hidden, context)).command,
    "hello greet --name $'bidi\\342\\200\\256evil'",
  );
  assert.deepEqual(issueAnswer(new Issue().next(shown)).next, [shown]);
  assert.deepEqual(issueAnswer(new Issue().next(hidden)).next, [
    { description: 'greets', command: "hello greet --name $'bidi\\342\\200\\256evil'" },
  ]);
});

test('a refused step written by hand names its command quoted', async () => {
  const context = {
    tool: 'hello',
    input: {},
    global: [],
    directories: [],
    knowsSchema: () => false,
  };
  const step = { description: 'greets', command: 'hello greet | a\u202eb' };
  const { error } = await $try(stepAnswer(step, context));
  assert.ok(error instanceof Refused);
  assert.match(
    issueAnswer(error.issues[0] ?? new Issue()).message,
    /a step names the command \$'hello greet \| a\\342\\200\\256b', which is no plain call of hello/,
  );
});
