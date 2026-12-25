import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineStep } from '#command';
import { callStep, lineOf, optionWords, staticStepAnswer, wordsOf } from '#core';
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
    'hello a=~',
    'hello --x=~',
    'hello x:~',
    'hello a=b:~',
    'hello a#b~c',
    'hello greet x#y',
    'hello a^b',
    'hello a!b',
    'hello a]b',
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
  const hidden: [string, string][] = [
    ['bidi\u202eevil', "$'bidi\\342\\200\\256evil'"],
    ['zero\u200bwidth', "$'zero\\342\\200\\213width'"],
    ['line\nbreak', "$'line\\012break'"],
    ['esc\x1bx', "$'esc\\033x'"],
    ['tab\tx', "$'tab\\011x'"],
    ['no\u00a0break', "$'no\\302\\240break'"],
    ['e\u034f', "$'e\\315\\217'"],
    ['tag\u{e0041}', "$'tag\\363\\240\\201\\201'"],
    ["it's\\\n", "$'it\\'s\\\\\\012'"],
  ];
  for (const [value, word] of hidden) {
    assert.equal(lineOf(['hello', value]), `hello ${word}`, JSON.stringify(value));
    assert.deepEqual(wordsOf(lineOf(['hello', value])), ['hello', value], JSON.stringify(value));
  }
  assert.equal(lineOf(['hello', 'a\ud800b']), "hello 'a�b'");
  assert.deepEqual(wordsOf(lineOf(['hello', 'a\ud800b'])), ['hello', 'a�b']);
  const fillers = ['\u115f', '\u1160', '\u3164', '\uffa0'];
  for (const filler of fillers) assert.ok(lineOf(['hello', filler]).startsWith("hello $'\\3"));
  assert.equal(lineOf(['hello', 'Zoë 7 – €, 東京!']), "hello 'Zoë 7 – €, 東京!'");
});

test('a combining mark and every number show, so a value keeps its accents and vowel signs', () => {
  const shown = [
    'Ju\u0308rgen.png',
    '\u0939\u093f\u0928\u094d\u0926\u0940',
    '\u00bd',
    '\u00b2',
    '\u2163',
  ];
  for (const value of shown) {
    assert.equal(lineOf(['hello', value]), `hello '${value}'`, JSON.stringify(value));
    assert.deepEqual(wordsOf(lineOf(['hello', value])), ['hello', value], JSON.stringify(value));
  }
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

test('a step to a call of adx goes out written from its words, a character that does not show as its bytes, through stepAnswer and through staticStepAnswer alone', async () => {
  const context = {
    tool: 'hello',
    place: 'hello greet',
    input: {},
    global: [],
    directories: [],
    knowsSchema: () => false,
  };
  const called = callStep('greets', ['hello', 'greet', '--name', "Ada O'Hara", 'bidi\u202eevil']);
  const written = {
    description: 'greets',
    command: "hello greet --name 'Ada O'\\''Hara' $'bidi\\342\\200\\256evil'",
  };
  assert.deepEqual(lineStep(await stepAnswer(called, context), 'hello'), written);
  assert.deepEqual(lineStep(staticStepAnswer(called, 'the issue X'), 'hello'), written);
});
