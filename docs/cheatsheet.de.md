# adx auf einen Blick

## Die Idee

adx ist ein TypeScript-Toolkit für Kommandozeilen-Tools, die ein KI-Agent bedient.
Du beschreibst jeden Befehl mit einem Zod-Schema seiner Eingabe, einem seiner Antwort und einer Funktion.
adx liest die Argumente, prüft sie, schreibt die Antwort und setzt den Exit-Code.

Von den 16 Agent-DX-Regeln sind 15 eingebaut. Regel 6, der Agent-Skill, ist Sache des Autors.

## Das kleinste Tool

Die zwei Blöcke sind zusammen eine Datei, `hello.ts`. Der Befehl steht in `commands`, der Tabelle der Befehle.

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    greet: read({
      description: 'greets one person',
      input: z.object({ name: z.string().describe('who to greet') }),
      example: { name: 'Ada' },
      output: z.object({ greeting: z.string() }),
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
    }),
  },
});
```

```ts
if (import.meta.main) await hello.main();
```

Dazu eine `tsconfig.json` mit einer Zeile:

```json
{ "extends": "@honeyglass/adx/tsconfig.json" }
```

adx braucht Node 24.2 oder neuer.

## Was der Aufrufer dafür bekommt

- Text am Terminal, JSON in einer Pipe.
- `--name` als Option, die ganze Eingabe als `--input`, oder beides in einem Aufruf.
- Alle Fehler eines Aufrufs in einer Antwort, jeder mit Hinweis.
- `hello schema greet`: die genaue Eingabe und die Antwort als JSON Schema.
- `hello schema`: Name, Version, Beschreibung und Skill des Tools, wie die Startantwort sie zeigt, jeder Code, was jede Aktion von Ablehnung verlangt, die Optionen, die adx jeder Art von Befehl gibt, und die Grenzen, an die ein Aufruf stößt.
- `hello` allein: die Befehle und der erste Schritt.
- Exit-Codes 0, 1 und 2.
- Ein Tippfehler in einem Feldnamen kompiliert nicht.

## Die API

### Das Tool

- `tool({ name, version, description, commands })`: legt das Tool an.
- Jeder Name, den das Tool vergibt, hat eine Form, sonst beim Start ein `DECLARATION`-Fehler: Der Name des Tools hat die Form eines Skill-Namens, ein Root und eine Datenart sind Buchstaben, Ziffern und `-`, ein Code ist Großbuchstaben, Ziffern und `_`, und eine Variable Buchstaben, Ziffern und `_`, keine Ziffer zuerst. Die Version ist ein Token nach RFC 9110, etwa `2.1.0-rc.1`, ohne Leerzeichen. Kein Root heißt wie eine Option von adx, etwa `input` oder `version`.
- `commands`: die Tabelle der Befehle. Ein Schlüssel ist ein Wort des Aufrufs, und eine Tabelle in der Tabelle ist eine Gruppe: `friends: { add }` ist `hello friends add`. Kein Befehl und keine Gruppe oben in der Befehlstabelle darf `schema` heißen, sonst ein `DECLARATION`-Fehler beim Start. Das Tool nimmt die globale Eingabe, für die seine Befehle gemacht sind (siehe Globale Eingabe).
- `skill`: optional, der Name des Agent-Skills, der in `~/.claude/skills/<name>/SKILL.md` liegt: Kleinbuchstaben, Ziffern und Bindestriche, höchstens 64 Zeichen, sonst beim Start ein `DECLARATION`-Fehler. Das Tool öffnet die Datei nie. Nur das Testkit liest ihr Frontmatter.
- `roots`, `remotes`: die Verzeichnisse und Server, die das Tool nutzen darf.
- `programs`: die Programme, die das Tool ausführt. adx führt kein anderes aus, und `schema` listet jedes mit seinen Pfaden und Grenzen.
- `stored`: jede Datenart, die das Tool speichert, mit ihrer Version.
- `schemas`: Schemas, die ein Aufrufer schreibt und die kein Befehl als Ganzes nimmt, jedes unter einem Namen (siehe Ablehnungen).
- `start`: die ersten Schritte der Startantwort, als Funktion.
- `next`: Schritte nach einem Befehl oder einem Code, die in ein anderes Verzeichnis führen, mit `after` (siehe Schritte).
- `hello.main()`: führt einen Aufruf aus.

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  roots: [home],
  commands: {
    greet,
    languages,
    language,
    friends: { add, count },
  },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});
```

### Die drei Arten von Befehlen

- `read({...})`: liest nur. Handler: `run`.
- `list({...})`: antwortet mit einer Liste. Handler: `run`. Braucht `item`, `key`, `fields`.
- `effect({...})`: ändert etwas. Handler: `plan.run`, bei einem Senden auch `apply.run`.

Jede gibt den Befehl zurück, einen Wert. Schreib ihn in die Tabelle, oder halte ihn in einer `const` über dem Tool: Sie ist sein Handle für Schritte und Tests. Die Konstante einer Liste heißt nach dem, was sie listet, etwa `languages`.

### Eigenschaften, die jede Art hat

- `description`: ein Satz, was der Befehl tut.
- `input`: das Zod-Schema der Eingabe. Jedes Feld ist auch eine Option.
- `example`: eine gültige Eingabe, Pflicht, sobald die Eingabe ein eigenes Pflichtfeld hat; ein globales Feld nimmt seinen Wert aus dem `example` von `global()`. adx prüft sie beim Start, der Test ruft sie auf.
- `values`: woher die Werte eines Feldes kommen.
- `next`: die Schritte nach einem Erfolg. Bekommt die Antwort und die Eingabe.
- `text`: der Text des Ergebnisses am Terminal.
- `global`: wie der Befehl die globalen Felder nutzt (siehe unten).

### Eigenschaften einer Art

- `read`: `output` (das Schema der Antwort), an jedem `read`. Der Befehl nimmt `--fields`, und `schema` zeigt die Antwort. adx parst jede Antwort damit, also ist ein Schlüssel, den es nicht deklariert, ein `DECLARATION`-Bug, und ein Default oder eine Transformation wirkt.
- `list`: `item` (Schema eines Eintrags), `key` (das Feld, das einen Eintrag benennt), `fields` (weitere Felder der Kurzform), `pageSize`.
- `effect`: `plan` (`output`, das Schema dessen, was der Probelauf antwortet; `run`, das prüft und plant), `apply` bei einem Senden (`output`, das Schema dessen, was es hinzufügt, ein Objekt; `run`, das sendet; `verify`, der Aufruf, der zeigt, ob ein Senden gewirkt hat), `replace: false` (der Befehl nimmt kein `--replace`), `replace: 'always'` (der Befehl nimmt keines, und jedes seiner `files.write` ersetzt ohne es). `Written` ist das Schema dessen, was `files.write` antwortet, für das `plan.output` eines Effekts, der eine Datei schreibt.

```ts
output: Ticket,
```

### Handler: immer `(input, ctx)`

| Handler      | `ctx`                      |
| :----------- | :------------------------- |
| `run` (read) | `refuse`                   |
| `run` (list) | `refuse`, `page`           |
| `plan.run`   | `refuse`, `files`          |
| `apply.run`  | `refuse`, `act`, `planned` |

```ts
run: (_, { page }) => paged(LANGUAGES, page),
```

### Dateien in `plan`

```ts
plan: {
  output: Written,
  run: (note, { files }) => files.write(note.file, render(note)),
},
```

```ts
plan: {
  output: Written,
  run: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
},
```

- `files.write(file, data)`: merkt eine neue Datei vor. Gibt es die Datei schon, braucht der Aufruf `--replace`. Enthält die Datei dieselben Bytes, wird nichts geschrieben, der Aufruf braucht kein `--replace`, und die Antwort meldet `unchanged: true`. Ein Link am Ziel zählt als Datei, die es gibt, wohin er auch führt; `--replace` ersetzt den Link, nie sein Ziel.
- `files.update(file, limit, old => next)`: merkt eine Änderung vor. adx liest die Datei selbst, bis zur Grenze, und ruft die Funktion auf. Nimmt kein `--replace`. Fehlt die Datei: `FILE_NOT_FOUND`, Aktion `fix`. Ein Link, ein Verzeichnis oder eine Spezialdatei: `NOT_A_FILE`, und nichts ändert sich. Antwortet die Funktion den Text, den die Datei enthält, wird nichts geschrieben, und die Antwort meldet `replaces: false` und `unchanged: true`.
- Ein echter Lauf, der nichts schreibt, antwortet trotzdem `code: APPLIED` und `state: Nothing was changed.`. `unchanged` steht pro Datei, `code` für den ganzen Aufruf. Ein Schreiben, das nichts schreibt, setzt keinen Modus.
- Beide antworten `{ file, bytes, replaces }`, beim Ersetzen auch `changes`.
- adx schreibt alle vorgemerkten Dateien nach `plan`, alle oder keine. Im Probelauf schreibt adx nichts.
- `replace: 'always'` am Befehl: für abgeleitete Dateien, die das Tool aus seinen Daten neu baut. Jedes `files.write` des Befehls ersetzt ohne `--replace`, und die Antwort meldet `replaces: true`. Es gilt für alle Dateien des Befehls, also kann ein Befehl, der auch eine gepflegte Datei schreibt, es nicht nutzen.
- Dateien gibt es nur in `plan`. Ein `files.remove` gibt es noch nicht.

```ts
replace: 'always',
plan: {
  output: Written,
  run: async ({ file }, { files }) => {
    const names = (await friendNames()).join('\n');
    return files.write(file, names, { mode: 0o644 });
  },
},
```

### Senden in `apply`

```ts
apply: {
  output: z.object({ ticket: Ticket }),
  run: async ({ project, title, body, label }, { act }) => {
    const data = { title, body, labels: label };
    const request = api.post(['projects', project, 'tickets'], data);
    return { ticket: await act.send('the new ticket', request, Ticket) };
  },
  verify: () => tickets.step(),
},
```

- `act.send(label, request, schema, { on })`: sendet. `on` ordnet einen Status zu wie bei `get`. `act` gibt es nur in `apply`, und `apply` läuft im Probelauf nie.
- `apply.run` gibt nur zurück, was der echte Lauf hinzufügt. Der echte Lauf antwortet, was `plan.run` zurückgegeben hat und was `apply.run` zurückgegeben hat, zusammengeführt. `apply.output` deklariert den zweiten Teil, und `apply.run` muss es antworten. Ein Feld steht in `plan.output` oder in `apply.output`, nie in beiden, und `apply.output` nennt jedes Feld, das `apply.run` hinzufügt: Eines, das weitere Felder nimmt, wird abgelehnt, ebenso ein `plan.output` neben `apply`, das weitere Felder nimmt.
- Der Probelauf antwortet mit dem, was `plan.run` zurückgibt. Beide Läufe haben dieselben Felder, der echte dazu die von `apply.output`. `plan.output` deklariert das Schema des Probelaufs, und `schema` zeigt die Antwort beider Läufe, mit den Schlüsseln von `apply.output` optional.
- `--dry-run` hat jeder Effekt. Es lässt sich nicht abschalten.

### Globale Eingabe

- `const project = global({ input, example, values })`: Jeder Befehl nimmt die Felder, etwa `--project`. Das Tool nennt keine globale Eingabe: Es nimmt die, für die seine Befehle gemacht sind, und eine Tabelle, die zwei mischt, kompiliert nicht. `values` nimmt jede Quelle außer `keyOf` und `detailOf`, die dort nicht kompilieren.
- `project.read`, `project.list`, `project.effect`: die drei Arten, mit den globalen Feldern in jedem Handler typisiert. Ein Tool ohne globale Eingabe nimmt die drei direkt aus adx.
- `global: false` an einem Befehl: Er nimmt kein globales Feld (etwa `whoami`). Ein eigenes Feld darf den Namen eines globalen Feldes haben; adx trägt seinen Wert nur über `.carry`, das ihn an diesem Feld prüft, in ein globales Feld.
- `global: { project: 'optional' }`: Das Feld darf fehlen. `run` sieht `string | undefined`.
- `schema` zeigt pro Befehl, ob er die Option nimmt. adx trägt den Wert nur aus einem Aufruf eines Befehls, der sie nimmt, in Schritte zu Befehlen, die sie nehmen.
- `--help` und `schema` nennen die globalen Felder zuerst, und adx prüft sie zuerst, also bekommt eine Quelle eines eigenen Feldes ihre geprüften Werte.

```ts
// read, list and effect, with the project typed into every handler
export const { read, list, effect } = project;
```

```ts
global: { project: 'optional' },
```

### Wertequellen in `values`

- `z.enum([...])` im Schema: eine feste Liste. Mehr ist nicht nötig.
- eine Funktion: eine berechnete Liste, `() => [{ value, description }]`.
- `existing(source)`: ein neuer Name. `source` antwortet mit den vorhandenen Namen. `existing` lehnt nichts ab.
- `keyOf(list)`: Das Feld nimmt einen Schlüssel dieser Liste. Eine Liste, die das Tool nicht listet, ist beim Start ein `DECLARATION`-Fehler.
- `detailOf(list)`: wie `keyOf`, und dieser Befehl zeigt einen Eintrag ganz.
- `requires(['project', 'team'], source)`: um eine Quelle, die immer erst andere Felder braucht. adx lehnt mit einem Problem `MISSING_VALUE` pro genanntem Feld ab, das fehlt, in einer Antwort, und ruft `source` nur mit allen auf. Die Felder sind Text; einen anderen Typ nennt man einmal: `requires<'kind', Kind>(['kind'], source)`.
- `requires('project')`: Rückgabe einer Quelle, wenn von einem Wert abhängt, ob sie ein anderes Feld braucht. `requires('project', 'team')` nennt mehrere, und adx lehnt wie oben ab. Ein Name, der kein Feld des Befehls ist, kompiliert nicht, und aus einem Tool ohne Typen ist er ein `DECLARATION`-Bug, in beiden Formen.
- `(input, { refuse }) => refuse(...issues)`: eine Quelle, die den Aufruf mit dem ablehnt, was sie am Listen hindert, etwa `NO_CV`. Die Antwort hat die Aktion des ersten Problems. Ein solches Problem am eigenen Feld der Quelle nennt keinen Aufruf, der dieses Feld listet.
- `Source<{ project: string }>`: der Typ einer Quelle mit Namen. Er nennt die Felder, die sie liest. Eine Quelle direkt in `values` oder in `requires(fields, source)` braucht keinen Typ.

```ts
values: { name: existing(friendNames), lang: languageValues },
```

```ts
values: { lang: detailOf(languages) },
```

Jedes `id()`-Feld braucht eine Quelle. Sonst startet das Tool nicht.

### Ablehnungen

- `code('NO_FORMAL_GREETING', 'fix', 'hint')`: legt einen Code mit Aktion und Hinweis an.
- `.at('style', 'message')`: macht daraus ein Problem an einem Feld. Die Meldung ist Pflicht: Sie sagt, was in diesem Aufruf falsch ist, der Hinweis, was zu tun ist.
- `.at(['people', 2, 'name'], 'message')`: ein Problem an einer Stelle unterhalb eines Feldes. Die Liste beginnt mit einem Feld der Eingabe, dann folgt ein Schlüssel oder ein Index pro Ebene. Die Antwort schreibt `people.2.name`.
- `.at(home, 'message')`: ein Problem an einem Root, für ein Verzeichnis, das kein Feld nennt. Sein `path` ist der Name des Roots, und adx beendet die Meldung mit dem Verzeichnis des Aufrufs: Ein Handler bekommt keinen Pfad eines Roots.
- `.issue('message')`: ein Problem, das kein Feld betrifft. Es hat keinen `path`.
- `issue.at(['profile', 'blocks', id])`: das Problem einer reinen Funktion, gesetzt, sobald das Feld bekannt ist, mit `.at`, dem Wort, das ein Code hat; es nimmt ein Feld, einen Pfad oder einen Root und keine Meldung, und sein alter Pfad wird ersetzt. `issueAnswer(issue)`: das Problem so, wie die Antwort es schreibt; ein Schritt zu einem Befehl oder zu `schema` darin ist ein `DECLARATION`-Bug, denn nur ein Aufruf schreibt seine Zeile.
- `.next(step)`: gibt dem Problem einen Schritt, der weiterhilft, in seinem `next`; jeder Aufruf hängt einen hinter die anderen.
- `schemas: { person: Person }` im Tool: `schema` listet das Schema, `schema person` gibt es aus, und ein `INVALID_INPUT`-Problem darin nennt diesen Aufruf.
- `check(schema, value, path)`: prüft einen Teil im Handler, etwa einen, dessen Schema gespeicherte Daten bestimmen. Es antwortet `{ data, issues }`. Die Probleme haben den Code `INVALID_INPUT` und stehen am Pfad, einer Liste wie bei `.at`. Bei einem Schema aus `schemas` ist der Schritt in ihrem `next` `schema <name>`. Ein viertes Argument `{ as: Item }` nennt ein Schema aus `schemas`, dessen Schritt die Probleme statt des geprüften zeigen.
- `refuse(...)` aus `ctx`: lehnt ab, mit allen Problemen auf einmal. Der Handler gibt das Ergebnis zurück. Eine Regel, die das Schema nicht ausdrücken kann, oder eine über mehrere Felder steht im Handler.
- `failed(state, cause)`: wird in `apply` geworfen, mit einem Satz zum Zustand.

```ts
const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
```

```ts
return user.active ? user : refuse(inactive.issue(`${user.login} is deactivated`));
```

```ts
const [first, ...rest] = people.flatMap((person, i) =>
  people.findIndex(p => p.name === person.name) < i
    ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
    : [],
);
if (first !== undefined) return refuse(first, ...rest);
```

```ts
schemas: { person: Person },
```

```ts
const said = check(ABOUT[friend.kind], about, ['about']);
if (said.issues !== null) return refuse(...said.issues);
```

```ts
const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
```

Schichten: Argumente, Schema, jeder Wert gegen seine Liste, Handler.

### Schritte

- `greet.step({ lang: 'de' })`: ein Schritt zu einem Befehl. Er nennt nur echte Befehle und Felder.
- `requires` leitet adx ab: Pflichtfelder, die der Schritt offen lässt.
- `.requires('style')`: nur für ein optionales Feld, das der Schritt noch braucht.
- `step('upload the file')`: ein Schritt für die Person, ohne Befehl.
- Nur `command.step()`, `schema.step()` und `step()` machen einen Schritt: einer von Hand, `{ description, command }`, kompiliert nicht, und dort übergeben, wo die Typen nicht hinsehen, ist er ein `DECLARATION`-Fehler.
- Ein Wert mit einem Zeichen, das sich nicht zeigt, etwa einem Zeilenumbruch oder U+202E, steht in einem Befehl als seine Bytes in `$'...'`, auch das Datenverzeichnis. Ein Buchstabe, ein kombinierendes Zeichen, eine Zahl, ein Satzzeichen, ein Symbol und das einfache Leerzeichen zeigen sich als sie selbst, sodass `'Jürgen.png'` (u und U+0308, wie macOS es schreibt) sein zerlegtes ü behält.
- `schema.step('person')`: ein Schritt zu adx' eigenem Befehl `schema`, für ein angemeldetes Schema oder einen Befehl. Ein Name, den `schema` nicht kennt, ist ein `DECLARATION`-Fehler: beim Start in einem `after` für einen Code, sonst wenn ein Aufruf den Schritt schreibt.
- Folgt nichts, gibt `next` keinen Schritt zurück.
- `after(command, next)` in `next` des Tools: Schritte nach einem Befehl, die zu einem Befehl eines anderen Verzeichnisses führen. `next` bekommt, was das `next` eines Befehls bekommt. Eine Liste von Befehlen statt eines Befehls gibt jedem dieselben Schritte, und `next` muss zu jedem von ihnen passen.
- `after(code, next)` in `next` des Tools: Schritte für jedes Problem eines Codes, die zu einem Befehl eines anderen Verzeichnisses führen, hinter den Schritten, die das Problem selbst nennt. `next` bekommt nichts und antwortet mit Schritten zu Befehlen; adx prüft sie beim Start. Eine Liste von Codes statt eines Codes gibt jedem dieselben Schritte; eine Liste mischt keinen Code mit einem Befehl. Mehrere `after` für einen Code folgen in der Reihenfolge von `next`.
- Ein `after` tut nichts, bis das Tool es in `next` listet: Ein Tool, das eines anlegt und es nicht listet, antwortet bei jedem Aufruf mit einem `DECLARATION`-Fehler.
- `.carry('kind')` an einem Schritt: adx nimmt dieses Feld aus dem abgelehnten Aufruf nur, wenn der Zielbefehl den Wert in einem echten Aufruf annehmen würde: Er erfüllt das Schema, er steht in der Liste der Quelle des Feldes, und bei `existing` ist der Name nicht vorhanden. adx prüft die mitgetragenen Werte zusammen, als einen Aufruf, in der Reihenfolge der Felder; ein Wert, der auf ein anderes Feld wartet, wird geprüft, sobald dieses Feld genommen ist. Ein Wert, der einen anderen aus dessen Liste schiebt, bleibt weg, und ebenso einer, mit dem die Quelle des gelisteten Feldes einen Aufruf ablehnt, den sie ohne den Wert annimmt. Kann adx das nicht prüfen, bleibt das Feld weg: bei einer Quelle, die `requires` antwortet, oder einer, die einen Remote aufruft. adx sperrt jeden Remote, während es eine Ablehnung beantwortet, also sendet eine Ablehnung nie eine Anfrage.
- `.lists('name')` an einem Schritt: Der Schritt nennt die Option ohne Wert, also listet der Aufruf ihre Werte. Nur für ein Feld mit einer Quelle in `values` des Zielbefehls, also nicht für ein globales Feld und nicht für ein Feld, dem der Schritt einen Wert gab. Das Feld steht nicht in `requires`, und `.requires` und `.lists` für ein Feld kompilieren nicht.

```ts
next: [after(whoami, () => [tickets.step()])],
```

```ts
after(frozen, () => [envs.step()]),
```

```ts
after(wrongKind, () => [show.step().carry('kind').lists('name')]),
```

```ts
next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
```

### Verzeichnisse und Dateien

- `root('home', envDir('HELLO_HOME'), { description: 'holds the friends' })`: das Datenverzeichnis. Ohne zweites Argument liegt es in `~/.hello`, abgeleitet aus dem Namen des Tools. `description` ist Pflicht: `schema` zeigt sie mit dem Ort des Roots. Ein Feld darf nicht den Namen eines Roots haben.
- `envDir('NOTES_HOME', '~/notes')`: ein eigener Ort. adx liest keine `XDG_*`-Variable.
- `root('module', marker('go.mod'), { description })`: das nächste Verzeichnis mit dieser Datei. `cwd`: das Arbeitsverzeichnis.
- `root('files', envDir('NOTES_FILES', '~'), { description, readOnly: true })`: ein Root, in den adx kein Schreiben vormerkt, für die Dateien, die die Person nennt. Ein Schreiben oder Ändern einer seiner Dateien ist `DECLARATION`, ein `outFile` von ihm `DECLARATION` beim Start.
- `root('assets', new URL('../assets', import.meta.url), { description, readOnly: true })`: ein Verzeichnis an einem festen absoluten Pfad, als Datei-URL oder als Text, der nur liest; keine Option, kein Ort in `schema`, kein Seed in einem Test. Eine Ablehnung einer Datei, die das Tool dort nennt, oder des Verzeichnisses ist von der Aktion `bug`: Die Installation ist kaputt.
- `dir(root, { label: 'directory' })`, `inFile(root, { label: 'note' })`, `outFile(root, { label: 'note' })`: Schemas für Pfade in einem Verzeichnis, relativ, oder absolut in den Root führend und dann relativ zu ihm genannt; außerhalb, oder ein Schreiben an einem Link außerhalb, ist `PATH_OUTSIDE`. `label` ist das Wort für die Datei in einer Meldung; das Feld kennt adx. Jede Ablehnung der Datei steht an ihrem Feld.
- `inFile([here, files], { label: 'file' })` mit `here = root('here', cwd, { description, readOnly: true })`: `dir` und `inFile` nehmen eine Liste von Roots. Ein relativer Pfad zählt ab dem ersten, `..` aus ihm heraus nur in einen späteren; ein absoluter Pfad gehört zum ersten Root, in den sein Weg führt. `path` ist relativ zu diesem Root, und ein Schritt nennt den Pfad ab `/`. Ein Pfad in keinem: `PATH_OUTSIDE`, benannt, wie er getippt wurde. `outFile` nimmt einen Root.
- `inFile([here, files], { label: 'file', remote: web })` mit einem öffentlichen `web`: Ein Wert, der mit einem URL-Schema (scheme) und `//` beginnt, etwa `https://`, ist eine Adresse, die `web` liest, jeder andere eine Datei, auch `a:b.md`. Der Handler bekommt `File | RemoteFile`, beide gelesen mit `text(limit)` und `bytes(limit)`. adx prüft jede Adresse an ihrem Text vor dem Handler, neben den Pfaden: Eine verweigerte Datei und eine verweigerte Adresse eines Aufrufs stehen in einer Antwort, jede an ihrer Stelle, etwa `notes.1`. Ein Remote, der nicht öffentlich ist oder den das Tool nicht auflistet: `DECLARATION` beim Start. Ein Schritt nennt eine Adresse, wie sie getippt wurde.
- Ein Pfad, den der Aufrufer gewählt hat und den das System verweigert, wegen eines Rechts, eines Verzeichnisses oder eines Orts, der nur gelesen werden kann: `PATH_REFUSED`, Aktion `fix`. Jeder andere Systemfehler, und jeder an einer Datei des Tools: `SYSTEM_REFUSED`, Aktion `ask`. Die Meldung nennt den Pfad relativ zu seinem Root.
- `home.file('cvs/jane.json', { at: 'cv', label: 'CV' })`: eine eigene Datei des Tools. Jede Ablehnung steht an `at`, einem Feld oder einem Root, und ihre Meldung nennt `label`: "The CV cvs/jane.json holds no JSON". `{ label: 'index' }` für eine Datei, die kein Feld nennt: Ohne `at` steht sie an ihrem Root. Jedes andere `at`, ein Tippfehler oder ein anderer Root, ist `DECLARATION`, bevor die Datei genutzt wird.
- `home.list('friends', '.json', { label: 'friend' })`: jeder Eintrag eines Unterverzeichnisses, dessen Name auf das Suffix endet, was er auch ist. Das Lesen eines Eintrags, der keine reguläre Datei ist: `NOT_A_FILE`. Ein fehlendes Verzeichnis ist eine leere Liste (in einem Root an einem festen Pfad eine Ablehnung der Aktion `bug`), alles andere an seiner Stelle oder auf seinem Weg `NOT_A_DIRECTORY`.
- `File`: `path`, `typed`, `exists`, `text(limit)`, `bytes(limit)`, `json(limit, schema)`. `typed` ist der Pfad, wie der Aufrufer ihn getippt hat, wie der Code ihn für `home.file` schrieb, relativ zum Root für einen gelisteten oder durchlaufenen Eintrag. `exists` ist wahr für alles, was dort steht, auch für einen Link oder ein Verzeichnis.
- `RemoteFile`: `url`, die URL, wie adx sie liest, ohne ihr Fragment, `typed`, wie der Aufrufer sie getippt hat, `text(limit)`, `bytes(limit)`. Jedes Lesen sendet erneut; über der Grenze `INPUT_TOO_LARGE`, wie bei einer Datei.
- `Dir`: `path`, `walk(suffix)`: jeder Eintrag darunter, dessen Name auf das Suffix endet. Es betritt jedes Verzeichnis, nennt alles andere, auch einen Link, und betritt keinen Link.
- adx folgt keinem Link unterhalb des Verzeichnisses eines Roots: Ein Link, eine Datei oder eine Spezialdatei auf dem Weg eines Pfads ist `NOT_A_DIRECTORY`.

### Das Datenverzeichnis

- Verschieben: mit der Variable (`HELLO_HOME`) oder mit der Option des Roots (`--home`). Die Option gewinnt und lässt sich nicht abschalten.
- Auch das allein aufgerufene Tool nimmt die Option. Eine allein aufgerufene Gruppe, `schema` und `--version` antworten in jedem Verzeichnis gleich, also lehnen sie sie ab: `UNKNOWN_OPTION`, "leave it out".
- adx trägt das Verzeichnis in jeden Befehl, den es in `next` oder in einem Problem nennt, auch in den Aufruf des Tools allein, sobald es nicht der Standard ist. Ein Befehl an eine allein aufgerufene Gruppe nennt keines, denn die Gruppe lehnt die Option ab.
- Ein Verzeichnis aus Variable oder Option muss existieren. Ein leerer Wert, ein relativer Pfad, eine Datei oder ein fehlendes Verzeichnis: `ROOT_NOT_FOUND`, Aktion `ask`; ein Verzeichnis, das das System verweigert: `SYSTEM_REFUSED`. Beide stehen am Root. adx weicht nie auf den Standard aus.
- Das Standardverzeichnis darf fehlen. Ein Lesebefehl und ein Probelauf legen nichts an. Der erste echte Schreibvorgang legt es an.
- Modi: `0700` für Verzeichnisse, `0600` für Dateien. Eine ersetzte Datei behält ihren Modus.
- `files.write(file, data, { mode: 0o644 })`: ein eigener Modus, der auch bei einem Ersetzen gilt.
- Jeder Effekt nimmt `--replace`. Auf einen neuen Namen geht es durch. Merkt der Plan kein `files.write` vor, wird es abgelehnt.
- Mit `replace: false` listet `schema` die Option nicht, und der Hinweis bei einer vorhandenen Datei lautet "pick another name".
- `changes`: `{ added, changed, removed, more }`. JSON-Pfade, sonst Zeilen, höchstens 20 pro Liste. `more` zählt den Rest. Ein Plan darf sein eigenes `changes` zurückgeben.
- adx speichert keine Geheimnisse. Ein Token kommt aus einer Umgebungsvariable, etwa `bearer('TRACKER_TOKEN')`. Es geht nur über `https`, oder über `http` an `localhost`, `127.0.0.1` oder `[::1]`. Jede andere `http`-URL einer Remote mit Token wird vor einer Anfrage abgelehnt: eine feste URL oder ein Fallback im Tool als `DECLARATION`-Fehler beim Start, eine aus der Variable mit `URL_NOT_ALLOWED` beim Aufruf.

Faustregel: `add`, `create`, `save` nutzen `files.write`. `edit`, `update`, `append` nutzen `files.update`.

```ts
const edit = effect({
  description: "changes a friend's language",
  input: Friend,
  example: { name: 'ada', lang: 'en' },
  values: { name: friends },
  replace: false,
  plan: {
    output: Written,
    run: ({ name, lang }, { files }) =>
      files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
  },
});
```

### Gespeicherte Versionen

- `stored('friend', 2, FriendV2)`: eine Datenart mit ihrer Version.
- `.migrate(1, FriendV1, old => ...)`: eine ältere Version und der Schritt zur nächsten. Mehrere nennst du vom neuesten abwärts.
- `stored: [Friend]` im Tool: Pflicht für jede Datenart. Eine fehlende wird abgelehnt, wo `file.json`, `Friend.parse` oder `Friend.stringify` während eines Aufrufs auf sie trifft, als `DECLARATION`-Bug. In `plan` ist noch nichts geschrieben; in `apply` sind die Dateien des Plans schon geschrieben, und der Zustand nennt sie.
- `Friend.stringify(value)` schreibt `"version": 2` in den Text. `Friend.parse(text)` und `file.json(limit, Friend)` lesen ihn. Eine Datei ohne das Feld ist Version 1.
- Ein Lesen wandelt eine ältere Datei nur im Speicher um. Der nächste echte Schreibvorgang legt die neue Version ab.
- Neuere Version: `NEWER_VERSION`. Schema nicht erfüllt: `STORED_INVALID`. Beide haben die Aktion `ask`.
- Die Nummer zählt die Version einer Datenart, nicht das Release des Tools. Du erhöhst sie von Hand, wenn sich die gespeicherten Felder ändern.
- Sie sinkt nie und wird nie zweimal vergeben. Jede Datenart hat ihre eigene Nummer, und `tool schema` zeigt sie.
- Das Testkit schreibt beim ersten Lauf einen Fingerabdruck jedes Schemas pro Nummer in eine Datei neben der `package.json`. Danach vergleicht es. Ändert sich das Schema ohne die Nummer, schlägt der Test fehl.

```ts
const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));
```

### Server

- `remote('tracker', { label: 'the tracker', url: envUrl(...), auth: bearer('TRACKER_TOKEN') })`. `label` ist Pflicht: eine Meldung nennt den Remote damit, "GET /tickets/7 of the tracker: ...".
- `timeout`, `bytes`: ein Versuch einer Anfrage in Millisekunden, und die größte Serverantwort, gezählt aus dem Netz und entpackt. Eine ganze Zahl bis zu adx' 30.000 Millisekunden und 16 MiB, die gelten, wenn sie fehlen; eine höhere ist `DECLARATION`. Aus dem Netz liest adx höchstens `bytes` und 16 KiB Kopf, die Rahmung eingeschlossen.
- Jede Anfrage sendet `user-agent: <name>/<version>` des Tools. Eine Serverantwort in einer anderen Kodierung als keiner, `identity`, gzip, deflate oder br ist `SERVER_REFUSED`.
- `remote('web', { label: 'the web', public: true, redirects: 5 })`: das offene Web, an Stelle von `url`. `web.get(url, 'bytes' | 'text', { at: 'posting' })` liest die ganze URL, die das Feld nannte, ein oberstes Feld des Befehls, sonst `DECLARATION`: https auf Port 443 an einer öffentlichen Adresse, neu geprüft bei jeder von höchstens `redirects` Weiterleitungen, sonst `URL_NOT_ALLOWED` am Feld. Kein `auth`, kein `post`: beides kompiliert nicht, und nichts auf `Remote` allein. Eine Meldung setzt eine URL, zu der eine Weiterleitung führte, in Anführungszeichen.
- `envUrl('TRACKER_URL', fallback, ['staging.tracker.example.com'])`: die Variable darf nur den Host des Fallbacks oder einen aufgezählten nennen, sonst `URL_NOT_ALLOWED`. Kein Proxy der Umgebung wird benutzt. Unter dem Testkit bekommt ein Mock das Token `adx-kit-token`, nie das der Variable.
- `api.get(path, schema, { query, on })`: liest. Jede Serverantwort läuft durch ihr Schema.
- `on: { 404: undefined }`: Bei diesem Status antwortet `get` mit dem Wert, hier `undefined`. Jeder andere Status geht auch, etwa ein 409.
- `api.post(path, body)`: baut eine Anfrage (auch `put`, `patch`, `delete`). Erst `act.send` sendet sie.
- Ein Pfad ist ein Array aus Teilen: `['projects', project, 'tickets']`.
- Ein Lesen versucht adx bis zu 3-mal erneut, mit wachsender Pause, bei einem Netzwerkfehler, einem 429 oder einem 503.
- Ein Senden versucht adx nie erneut. Der Agent bekommt die Aktion `retry` und den `verify`-Schritt.
- Eine abgelehnte Anfrage, auch ein 2xx, das adx nicht lesen kann, nennt den Status oder den Fehler, die Sekunden, dann die Serverantwort in Anführungszeichen: ihre letzten 20 Zeilen, höchstens 2.000 Zeichen, das Token als `***` gestrichen, so wie es geschrieben ist. Die Serverantwort steht nie im Hinweis.
- Das Token steht in einer Umgebungsvariable. `schema` nennt die Variable, nie ihren Wert. Fehlt sie: `ENV_MISSING`, Aktion `ask`.

```ts
const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
```

### Programme

- `program('soffice', { label: 'LibreOffice', paths: [...], timeout: 120_000, bytes: 20_000_000, codes: { missing, failed, timeout } })`: ein Programm, das das Tool ausführt, aufgelistet in `tool({ programs })`. Jeder Teil ist Pflicht, sonst `DECLARATION` beim Start.
- `paths`: absolute Orte, der Reihe nach. Der erste, an dem eine Datei liegt, die das System ausführen kann, ist das Programm. adx sieht nirgends sonst nach, auch nicht in `PATH`; ein bloßer Name ist `DECLARATION`.
- `timeout`, `bytes`: der längste Lauf in Millisekunden, nach dem adx das Programm mit jedem Kind in seiner Prozessgruppe anhält und der Lauf endet, und die größte Datei, die adx zurückliest. Ganze Zahlen ab 1.
- `codes: { missing, failed, timeout }`: drei Codes des Tools. adx meldet sie, wenn das Programm an keinem seiner Pfade liegt, wenn es mit einem Fehler, einem Signal, ohne Datei oder mit einer größeren endet, und wenn adx es anhält. adx baut die Meldung: "LibreOffice ended with exit code 1 after 0.4 seconds and said '...'", zuerst stderr, die letzten 20 Zeilen.
- `soffice.run({ at, args, inputs, target, env })`: führt das Programm in einem frischen Verzeichnis aus und antwortet mit den Bytes von `target`. Jeder Teil ist Pflicht. `at` ist ein oberstes Feld des Befehls, an dem jede Ablehnung des Laufs steht.
- `inputs`: Bytes, die adx schreibt, oder ein Verzeichnis, das adx verlinkt: `assets.dir('fonts')` eines Roots, der nur liest, oder `soffice.dir('../Resources/fonts')` neben dem Programm. Ein Verzeichnis eines Roots, der Schreiben annimmt, kompiliert nicht.
- `env`: die einzigen Variablen, die das Programm bekommt, auch nicht `PATH`.
- `runDir('profile')`, `runDir()`: ein Ort im Verzeichnis des Laufs, und das Verzeichnis. Ein Teil eines Arguments oder eines Werts von `env`, geschrieben `['file://', runDir('profile')]`; adx fügt die Teile zusammen und schreibt den Pfad selbst. Der Wert enthält nichts, was ein Handler lesen kann.
- Ein Ort (`target`, ein Schlüssel von `inputs`, `runDir(...)`) ist ein relativer Pfad aus Namen: kein `.`, `..`, leerer Teil oder NUL. Ein Literal, das keiner ist, kompiliert nicht; jeder andere Text ist `DECLARATION` beim Lauf. Kein Schlüssel von `inputs` liegt unter einem anderen (`a` und `a/b`), in keiner Reihenfolge.
- Gib einen Ort als Teil an, nicht als Text: adx streicht jeden Text aus `env` aus einer Meldung, und `'.'` würde jeden Punkt streichen.
- adx legt das Verzeichnis nur an einem Pfad aus Buchstaben, Ziffern, `.`, `_`, `~`, `-` und `/` an, also braucht es in einer URL keine Maskierung; jedes andere Temp-Verzeichnis ist `SYSTEM_REFUSED`, Aktion `ask`.
- Das Verzeichnis wird auf jedem Weg hinaus entfernt, auch bei einer Unterbrechung, welche Rechte das Programm darin auch gesetzt hat. Ein Tool, das selbst auf das Signal hört, hört es einmal und läuft weiter; jedes andere bekommt es erneut und endet. `run` ist für ein Programm, das außerhalb seines Verzeichnisses nichts hinterlässt, also startet es auch in einem Probelauf. Es ist keine Sandbox.

```ts
const converted = await soffice.run({
  at: 'docx',
  args: [
    '--headless',
    '--convert-to',
    'pdf',
    'cv.docx',
    ['-env:UserInstallation=file://', runDir('profile')],
  ],
  inputs: {
    'cv.docx': await docx.bytes(LIMIT),
    'fonts.conf': new TextEncoder().encode(FONTS),
    fonts: assets.dir('fonts'),
    office: soffice.dir('../Resources/fonts'),
  },
  target: 'cv.pdf',
  env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
});
return files.write(out, converted);
```

### Ein Tool in Verzeichnissen

- adx setzt keinen Aufbau voraus. Eine Datei geht, und ein Schnitt nach Features auch.
- `bin/`: der Einstieg, der `main()` aufruft. `cli/`: das Tool mit seiner Tabelle. Ein Verzeichnis pro Feature. `core/`: was Features teilen, etwa der Remote und `global(...)`.
- Ein Feature importiert nur aus `core/` und aus sich selbst, und nur `cli/` fügt Features zusammen. Das ist die Regel des Tools, nicht von adx.
- Ein Schema, das ein Befehl liest, steht im Befehl. Eines, das mehrere lesen, bekommt einen Namen, im Feature etwa `ticket.schema.ts`.

```ts
export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads and files tickets',
  remotes: [api],
  commands: {
    ticket: { list: tickets, show, create, schedule, close },
    whoami,
    stats,
  },
  next: [after(whoami, () => [tickets.step()])],
  start: () => [tickets.step()],
});
```

### Schemas von adx

- `id()`: ein Name aus Buchstaben, Ziffern, `-` und `_`.
- `multiline()`: Text mit Zeilenumbrüchen. `z.string()` ist eine sichtbare Zeile.
- `paged(all, page)`: schneidet eine Seite aus einem Array.

### Tests

```ts
test('tracker keeps the agent rules', t => conformance(t, tracker, samples));

test('the program keeps them too', t => conformance(t, ['node', 'bin/tracker.ts'], samples));
```

- `conformance`: prüft jeden Befehl gegen die 15 eingebauten Regeln, im Prozess oder als echtes Programm.
- `mock(api, routes)`, `reply(503)`: ein Server für den Test, als Tabelle von Routen. `reply(302, undefined, { location })` leitet weiter; Header-Namen zählen in jeder Schreibweise. Ein Mock eines öffentlichen Remotes nennt die ganze URL: `'GET https://jobs.example.com/1': 'text'`.
- `mock(soffice, { 'cv.pdf': PDF })`: ein Programm für den Test, als die Dateien, die es hinterlässt. adx spielt das Programm: Verzeichnis, `inputs`, die Dateien anstelle des Starts, `target` zurück. Eine Datei, die ein Mock hinterlässt, ist ein Ort wie ein Schlüssel von `inputs`. `exit(1, 'no such file')` (ein Code von 0 bis 255), `'missing'`, `'timeout'`: die drei Arten, wie ein Lauf scheitert. Unter dem Kit läuft nur ein Mock; ein Programm ohne Mock ist ein `DECLARATION`-Fehler und "not probed". Ein Mock erreicht auch ein Tool, das als Programm läuft.
- `samples`: `env`, `mocks`, `seed`, `skillFile`. Das, was nur du weißt. `seed: { home: 'tests/seed/home' }`: ein Verzeichnis pro Root, nach seinem Namen; ein Root ohne beginnt leer, ein anderer Name wird beim Start abgelehnt und kompiliert in den Samples eines Tools nicht.
- `tickets.invoke(input, samples)`: ein Befehl ohne argv, mit typisierter Eingabe; von den Samples nimmt er `env`, `mocks` und `seed`. Eine Option von adx ist ein Feld der Eingabe: `dryRun`, `replace`, `fields`, `cursor`, jede, wo der Befehl die Option nimmt. Der Aufbau des Tools wird zuerst geprüft.
- `run(tool, argv, options)`: ein ganzer Aufruf im Prozess des Tests. Antwortet mit `{ exitCode, stdout, stderr }`. Optionen: die Samples, `cwd`, `stdin` (ein Text oder `null`), `tty` (Text mit `true`, JSON mit `false`), `programs` (die deklarierten Programme, die wirklich laufen).
- Das Testkit zerlegt jeden genannten Befehl (in `next` oder in einem Problem) mit `unbash` und prüft, dass adx ihn kennt.
- Nennt das Tool einen `skill`, nennt der Test die `SKILL.md` des Repositorys in `samples.skillFile`. Das Testkit kopiert sie in ein Scratch-Home nach `.claude/skills/<name>/SKILL.md`, findet sie dort über ihren Namen und prüft: Sie existiert und hat ein Frontmatter mit `name` und `description`. Mehr liest es nicht. Ohne `skillFile` fällt die Prüfung durch.
- Ein Effekt, der `--replace` listet und nie ein `files.write` vormerkt, schlägt fehl: `replace: false` ergänzen.
- Ein `read` oder eine Liste, die neben dem Feld, das `--fields` nennt, ein weiteres beantwortet oder deren `--fields` allein keine Felder listet, schlägt fehl.
- `adxcheck report` und `adxcheck run`: dieselbe Prüfung als Befehl, eine Zeile pro Regel. Optionen: `--env NAME=value`, `--seed ROOT=directory`, `--skill-file <path>`, dann `--` und die Befehlszeile des Tools. Unter dem Kit geht eine Anfrage über eine Remote von adx nur an einen Mock, den das Kit gestartet hat, nie an eine andere URL, auch nicht an Loopback; ein Aufruf, der eine stellt, ist "not probed". Ohne Skill meldet der Bericht "none named", nicht "met". Eine nicht erfüllte Regel ist `RULE_NOT_MET`, Aktion `fix`.
- `adxcheck(args, options)`: ein Aufruf des Befehls `adxcheck` im Prozess des Tests. Antwortet mit `{ exitCode, stdout, stderr }`. Optionen: `tty` (Text mit `true`, JSON mit `false`).

> [!WARNING]
> Geschlossen sind nur die Anfragen über eine Remote von adx und die Programme, die ein Tool deklariert. Ein Handler, der selbst `fetch` aufruft, oder ein Programm, das nicht auf adx gebaut ist, erreicht das Netz; ein Handler, der ein Programm selbst startet, startet das echte.

```ts
test('a person at a terminal reads text', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], {
    ...samples,
    tty: true,
  });
  assert.equal(exitCode, 0);
  assert.equal(
    stdout,
    'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n\nresult:\n  Hello, Ada!\n',
  );
});
```

## Auf der Kommandozeile

Das Tool allein:

```console
$ hello | jq -c '.result | {name, skill}, .next[0].command'
{"name":"hello","skill":null}
"hello schema"
```

Das Schema:

```console
$ hello schema greet | jq -c '.result.input.required'
["name"]
$ hello schema | jq -c '.result.actions.ask'
{"exitCode":1,"description":"only the person can solve it: stop and ask"}
```

Eine Option ohne Wert listet ihre Werte:

```console
$ hello greet --style
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  option  style
  values  casual, formal
```

Die Eingabe als JSON, als Optionen oder gemischt:

```console
$ hello greet --input '{"name":"Ada","lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
$ hello greet --name Ada --input '{"lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
$ hello greet --name Ada --input '{"name":"Bob"}' | jq -r '.issues[0].code'
REPEATED_OPTION
```

Terminal und Pipe:

```console
$ hello greet --name Ada
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  greeting  Hello, Ada!
$ hello greet --name Ada | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}
```

Eine Ablehnung am Terminal:

```console
$ hello greet --nmae Ada
ok      false
code    REFUSED
action  fix
state   Nothing was changed.

issues:
  code     UNKNOWN_OPTION
  path     nmae
  message  greet has no option --nmae (its value was Ada)
  hint     Use an option the command lists
  next:
    description  shows what greet takes
    command      hello schema greet
```

Felder und Seiten einer Liste:

```console
$ hello languages --fields code,formal | jq -c '.result.items[0]'
{"code":"ar","formal":"As-salamu alaykum"}
$ hello languages --cursor 10 | jq -c '.next[0].command'
"hello languages --cursor 20"
```

Probelauf:

```console
$ hello friends add --name ada --lang de --dry-run | jq -c '.code'
"PLANNED"
$ hello friends add --name ada --lang de --dry-run | jq -r '.next[0].command'
hello friends add --name ada --lang de
```

Ersetzen:

```console
$ hello friends add --name ada --lang en | jq -r '.issues[0].hint'
add --replace to replace friends/ada.json
$ hello friends add --name ada --lang en | jq -r '.issues[0].next[0].command'
hello friends add --name ada --lang en --replace --dry-run
$ hello friends add --name ada --lang en --replace --dry-run | jq -c '.result.changes'
{"added":[],"changed":["lang"],"removed":[],"more":0}
```

Das Datenverzeichnis:

```console
$ hello friends add --name bob --lang en --home /tmp/h | jq -r '.next[0].command'
hello greet --lang en --home /tmp/h
$ HELLO_HOME= hello friends add --name | jq -r '.issues[0].code'
ROOT_NOT_FOUND
```

Eine Quelle, die zwei Felder braucht:

```console
$ tracker ticket schedule --milestone | jq -c '.issues[] | {code, path, command: .next[0].command}'
{"code":"MISSING_VALUE","path":"project","command":"tracker ticket schedule --project"}
{"code":"MISSING_VALUE","path":"team","command":null}
```

Das zweite Problem hat keinen Befehl: Die Teams brauchen erst das Projekt. Sein Hinweis sagt das.

Eine Antwort:

```json
{
  "ok": true,
  "code": "APPLIED",
  "action": "none",
  "state": "Written: friends/ada.json.",
  "result": {},
  "issues": [],
  "next": [{ "description": "...", "command": "...", "requires": ["..."] }]
}
```

Eine Ablehnung:

```json
{
  "ok": false,
  "code": "REFUSED",
  "action": "fix",
  "state": "Nothing was changed.",
  "result": null,
  "issues": [
    {
      "code": "UNKNOWN_OPTION",
      "path": "nmae",
      "message": "greet has no option --nmae (its value was Ada)",
      "hint": "Use an option the command lists",
      "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
    }
  ],
  "next": []
}
```

Jede Antwort hat diese sieben Schlüssel. Eine Ablehnung hat `result: null` und `next: []`; ein Erfolg hat `issues: []`.

Was adx jedem Tool noch gibt:

- `--output text` oder `--output json`: erzwingt die Form.
- `--dry-run`: an jedem Effekt.
- `--replace`: an jedem Effekt, außer mit `replace: false` oder `replace: 'always'`. Erlaubt `files.write`, eine Datei zu ersetzen.
- `--fields`: an jeder Liste und an jedem `read`. Ein `output`, das mit `.transform()` am ganzen Wert endet, hat keine Felder zum Kürzen; eines, das mit einem `.pipe()` in ein Objekt endet, hat die Felder dieses Objekts.
- `--home`: an jedem Befehl eines Tools mit einem solchen Root und am allein aufgerufenen Tool.
- `--help` und `--version`. Die Hilfe kommt aus der Befehlstabelle, einen Hilfetext schreibst du nicht. `--help` antwortet mit demselben JSON wie `schema <command>`, und am Terminal mit einem Text für Menschen. `--version` antwortet das Ergebnis `{ "version": "0.1.0" }`.
- `hello friends` (eine Gruppe allein): listet ihre Befehle.
- `read` und `list` lehnen `--dry-run` ab, wie jede unbekannte Option.

Was ein genannter Befehl mitträgt:

- die Felder, die du dem Schritt gegeben hast;
- bei einem abgeleiteten Befehl die Felder des Aufrufs mit demselben Namen, ein globales nur, wenn der Aufruf es auch nimmt;
- die globalen Felder, die der Aufruf und das Ziel beide nehmen, und das Datenverzeichnis, wenn es nicht der Standard ist.

Exit-Codes und Aktionen:

| Exit | Aktion  | Bedeutung                         |
| :--- | :------ | :-------------------------------- |
| 0    | `none`  | Erfolg                            |
| 1    | `fix`   | der Aufrufer ändert die Eingabe   |
| 1    | `ask`   | nur die Person kann es lösen      |
| 1    | `retry` | ein späterer Aufruf kann gelingen |
| 2    | `bug`   | das Tool ist kaputt               |

## Die 16 Regeln und der Teil von adx

adx baut 15 Regeln ein. Regel 6 ist die des Autors.

1. Rohes JSON als Eingabe: `--input` füllt dasselbe Schema wie die Optionen, auch zusammen mit ihnen.
2. Schema zur Laufzeit: `tool schema` gibt das Schema aus, mit dem adx prüft, dazu Aktionen, Codes (die von adx und die des Tools), Roots, Remotes, Programme, angemeldete Schemas und Versionen. `tool schema <command>` zeigt die Antwort als `answer`: Ein Ergebnis, das gekürzt werden kann, steht dort als `anyOf` aus dem ganzen Objekt, dessen `required` die Felder nennt, die es immer hat, und dem gekürzten. Das Testkit prüft jede Antwort dagegen.
3. JSON in der Pipe: nur adx schreibt auf stdout.
4. Harte Eingaben: `id()`, `dir`, `inFile`, `outFile`, jeder Pfad bleibt in seinem Root.
5. Probeläufe: `--dry-run` führt nur `plan` aus. `act.send` gibt es nur in `apply`. Der echte Lauf antwortet mit dem Plan und dem, was `apply` hinzufügt. Ersetzen braucht `--replace`, oder `replace: 'always'` an einem Befehl für abgeleitete Dateien, und zeigt `changes`.
6. Agent-Skill: nicht eingebaut. Den Skill schreibt der Autor. adx prüft nur, dass eine genannte Skill-Datei existiert und ein Frontmatter hat.
7. Prüfungen in Schichten: Argumente, Schema, Listen, Handler.
8. Fehler mit Hinweis: `code()` verlangt den Hinweis, `.at()` das Feld und die Meldung.
9. Alles oder nichts: alle Dateien gehen durch `write` und `update` in `plan`. adx schreibt sie am Ende.
10. Exit-Codes 0, 1, 2: adx setzt sie aus der Aktion des Codes.
11. Plan vor der Datei: `plan` ist die Antwort des Probelaufs.
12. Hinweise, die laufen: adx gibt dem Problem einen Schritt in seinem `next` aus der Quelle des Feldes, für ein Problem am Feld oder an einem seiner Einträge, oder aus einem `after` des Tools für seinen Code, und trägt das Datenverzeichnis hinein.
13. Optionen, die listen: jede Quelle in `values` beantwortet auch die leere Option.
14. Nächste Schritte: `start`, `next`, `after`, Schritte nur aus Befehlen, `requires` abgeleitet.
15. Nichts geht still durch: adx prüft jedes Argument selbst.
16. Sparsame Antworten: `fields`, `--fields`, `--cursor`, der Schritt zum `detailOf`-Befehl, `output` an einem `read`.

## Wie adx gebaut ist

- TypeScript mit Zod. Feldnamen sind Schlüssel des abgeleiteten Typs. Ein Tippfehler kompiliert nicht.
- Kein CLI-Framework. adx liest argv mit `util.parseArgs` (`strict: false`, `tokens: true`) und prüft jedes Token selbst.
- Eine Option, auf die eine Option folgt, gilt als ohne Wert gegeben. Eine unbekannte Option wird gesammelt, das Lesen geht weiter.
- Alle Fehler eines Aufrufs kommen in einer Antwort.
- Optionen und `--input` füllen ein Objekt. Ein Feld, das beide geben, wird abgelehnt (`REPEATED_OPTION`).
- Ein Feld `dueDate` ist die Option `--due-date`. Ein boolesches Feld ist eine Option vom Typ `boolean`, ohne Wert.
- Ein Feld nimmt keinen Namen einer Option, die adx seinem Befehl gibt: `input`, `output` und `help` an jedem Befehl, `cursor` an einer Liste, `fields` an einer Liste und an einem `read`. `dry-run` und `replace`, Optionen eines Effekts, sind auch an jedem Befehl vergeben. Ein Zusammenstoß kompiliert nicht. `version` ist frei.
- Routing und Hilfe kommen aus der Befehlstabelle von adx, die `commands` des Tools füllt.
- adx setzt keinen Verzeichnisaufbau voraus. Ein Befehl ist ein Wert, und die Tabelle nimmt ihn, wo immer er liegt.
- Der Agent-Skill gehört nicht zum Toolkit. Das Tool liest ihn nie, bettet ihn nie ein und gibt ihn nie aus. Es nennt nur den Skill, die Startantwort und `schema` zeigen den Namen.
- Die Codes und Aktionen von adx stehen einmal in adx. Jedes Tool gibt sie mit `tool schema` aus.
- Kein Anleitungstext und kein freier Hilfetext im Tool. Die ersten Schritte kommen aus `next` der Startantwort und aus den Hinweisen der Ablehnungen.
- `api` lässt seine Wiederholungen intern auf RxJS laufen und gibt jeder Anfrage ein Zeitlimit. Der Autor sieht davon nichts.
- adx behandelt jeden erwarteten Fehler intern, mit `$try` und `trySync$` aus `@honeyglass/utils/ts`. Ein Handler schreibt kein `try`. Ein Bug wird einmal gefangen, in `main()`: Aktion `bug`, Exit-Code 2.
- Node prüft keine Typen. Die Sicherheit gilt dort, wo `tsc --noEmit` läuft: im Editor, vor dem Commit und in CI.

## Bekannte Grenzen

- Eine gespeicherte Datei lässt sich über adx noch nicht löschen.
- Zwei Aufrufe, die dieselbe Datei im selben Moment schreiben, werden nicht abgestimmt. Der spätere gewinnt.
- Ein Handler, der selbst `node:fs` oder `fetch` aufruft, steht außerhalb der Regeln.
- Ein hartes Beenden des Tools, oder jedes andere Signal als SIGINT, SIGTERM und SIGHUP, das es beendet, etwa SIGQUIT, lässt das Verzeichnis eines laufenden Laufs zurück, das Programm, das er gestartet hat, und was dieses Programm anderswo hält. adx kann ein Programm nicht einsperren.
- Ein Kind, das die Prozessgruppe des Programms verlässt, etwa ein Daemon, läuft nach dem Lauf weiter, und was es in das Verzeichnis des Laufs schreibt, während adx das Verzeichnis entfernt, hält das Verzeichnis: Der Lauf antwortet `SYSTEM_REFUSED`. Ein Datei-Flag wie `chflags uchg` hält das Verzeichnis eines Laufs, ebenso ein Verzeichnis, das das Programm tiefer sperrt als der längste Pfad, den das System annimmt. Ein Tool, das den Listener von adx für eine Unterbrechung selbst entfernt, etwa mit `removeAllListeners`, hinterlässt bei einer Unterbrechung, was ein hartes Beenden hinterlässt. Ein Programm, das den Pfad des Verzeichnisses in anderer Form schreibt, behält ihn in einer Meldung.
- Der Skill wird nicht gegen das Tool geprüft.
- Zwei globale Eingaben in einem Tool, oder Befehle mit und ohne eine, lesen sich als `Index signature for type 'string' is missing in type 'Command<…>'`, und der Compiler kann auf einen Befehl jeder der beiden zeigen.
- Zwei Dateien, die einander beim Laden brauchen (`detailOf`, `keyOf`), scheitern an der Reihenfolge der Importe.
- Ein `verify` nennt einen Befehl seines eigenen Verzeichnisses. Ein `next` lässt sich mit `after` an das Tool verlegen, und die Schritte eines Problems, in seinem `next`, auch.
- Ein `after` in einer Datei, die nichts importiert, wird nie angelegt, also meldet es nichts. Ein `after` für einen Code, dessen Schritte keinen Befehl nennen, gehört zu keinem Tool, das adx erkennen kann, und wird nicht gemeldet. Der Start jedes Tools in einem Prozess liest jedes `after` für einen Code, das angelegt wurde, also lehnt eines, das wirft, mit keiner Liste antwortet oder einen Schritt hält, den nicht `command.step()`, `schema.step()` oder `step()` gemacht hat, jedes Tool des Prozesses ab.
