# adx

Kommandozeilen-Tools bauen, die KI-Agenten und Menschen beide gut benutzen können. In TypeScript.

## 1. Was adx ist

adx ist ein TypeScript-Toolkit für Kommandozeilen-Tools. Du beschreibst jeden Befehl mit einem Zod-Schema für seine Eingabe, einem für seine Antwort und einer Funktion, die die Arbeit macht. adx liest die Argumente, prüft sie, schreibt die Antwort und setzt den Exit-Code.

Der Name steht für Agent DX: wie leicht ein KI-Agent ein Tool benutzen kann. Ein Agent ist ein Programm, oft ein Sprachmodell, das dein Tool ausführt, um eine Aufgabe zu erledigen. Er kann keinen Kollegen fragen, was eine Option bedeutet. Er liest, was das Tool antwortet.

Die Idee: Der Agent urteilt, das Tool prüft. Ein Agent kann sich irren, ohne es zu merken. Darum läuft jeder Aufruf durch Prüfungen, die ablehnen, was nicht passt, und sagen, wie es zu beheben ist. Eine Regel, die nur im Prompt des Agenten steht, kann er übergehen. Eine Regel im Tool nicht.

Was ein Tool auf adx tut, ohne Code von dir:

- **JSON in der Pipe, Text am Terminal.** `hello greet --name Ada | jq` bekommt ein JSON-Dokument. Derselbe Aufruf am Terminal gibt dieselben Schlüssel als Text aus, den Kopf zuerst, und lässt einen Block weg, der nichts enthält.
- **Alle Fehler auf einmal, jeder mit seiner Lösung.** Alle Fehler eines Aufrufs kommen in einer Antwort zurück. Jeder nennt sein Feld, seine Lösung und, wo einer hilft, einen Befehl zum Ausführen.
- **Nichts geht still durch.** Ein unbekannter Befehl, eine unbekannte Option, ein unbekanntes Wort oder ein unbekanntes Eingabefeld wird abgelehnt. adx rät nie.
- **Optionen, die ihre Werte listen.** `--lang` ohne Wert antwortet mit den Sprachen, die das Tool kennt.
- **Ein Schema zur Laufzeit.** `hello schema greet` gibt die genaue Eingabe aus, die der Befehl annimmt, und die Form seiner Antwort. `hello schema` gibt jeden Code aus und was jede Aktion von Ablehnung verlangt.
- **Probeläufe.** Jeder Befehl, der etwas ändert, nimmt `--dry-run`. Er führt dieselben Prüfungen aus, antwortet, was geschehen würde, und ändert nichts.
- **Dateien werden ganz geschrieben.** Ein Befehl schreibt alle seine Dateien oder keine. Eine vorhandene Datei wird nur mit `--replace` ersetzt, außer das Tool baut sie aus seinen Daten neu, und ein Probelauf zeigt, was das Ersetzen ändert.
- **Nächste Schritte.** Das Tool allein sagt, wo man anfängt. Ein Erfolg nennt die Befehle, die folgen können, fertig zum Ausführen.
- **Kurze Antworten als Standard.** Eine lange Liste antwortet mit einer Kurzform. Der Aufrufer nennt die Felder, die er will, oder fragt nach der nächsten Seite.
- **Eine Antwortform.** Jedes adx-Tool antwortet mit demselben JSON, mit denselben vier Aktionen von Ablehnung und den Exit-Codes 0, 1 und 2. Ein Agent lernt es einmal.
- **Die Person entscheidet.** Ein Token kommt aus der Umgebung der Person, nie aus einem Aufruf. Eine Ablehnung der Aktion `ask` hält den Agenten an, bis die Person antwortet.
- **Tippfehler, die nicht kompilieren.** Jede Stelle, an der du ein Feld nennst, etwa `values: { lang: ... }`, prüft der TypeScript-Compiler. `values: { lnag: ... }` ist ein Fehler in deinem Editor.
- **Ein Testkit.** Ein Aufruf in `node --test` prüft jeden Befehl auf alles oben Genannte.

Diese Punkte sind 15 der 16 Agent-DX-Regeln. Die sechzehnte ist ein Handbuch für Agenten, der Agent-Skill. Den schreibst du: adx prüft nur, dass eine Skill-Datei, die du nennst, eine ist.

Die Liste gilt, solange deine Dateien durch `files` gehen und deine Anfragen durch einen Remote, die beiden Wege, die adx dir gibt. Ein Handler, der selbst `node:fs` oder `fetch` aufruft, steht außerhalb. Das Testkit führt jeden Probelauf in einem Testverzeichnis gegen einen Mock-Server aus und schlägt fehl, wenn einer von beiden berührt wurde.

Übliche CLI-Frameworks wie commander, yargs, oclif oder cobra lesen Argumente für einen Menschen, der eine Fehlermeldung liest und es noch einmal versucht. Was ein Agent darüber hinaus braucht, bleibt dir überlassen, in jedem Tool. oriko, ein CV-Tool, hat es von Hand geschrieben: etwa 1.450 Zeilen (etwa 950 ohne Leer- und Kommentarzeilen) und etwa 600 Zeilen Tests dafür.

Hier ist ein Aufruf mit zwei Fehlern. Ein übliches Framework hält beim ersten an, als Fließtext auf stderr:

```console
$ hello greet --nmae Ada again
error: unknown option '--nmae'
```

Der Agent erfährt einen von zwei Fehlern und keine Lösung. adx antwortet mit beiden in einer Ablehnung der Aktion `fix` und sagt, was der Aufruf hinterlassen hat. Jedes Problem nennt seine Stelle, seine Lösung und einen Befehl, der weiterhilft:

```json
{
  "code": "UNKNOWN_OPTION",
  "path": "nmae",
  "message": "greet has no option --nmae (its value was Ada)",
  "hint": "Use an option the command lists",
  "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
}
```

## 2. Schnellstart

### Installieren

adx braucht Node 24.2 oder neuer. Node führt `.ts`-Dateien dann direkt aus.

```console
$ mkdir hello && cd hello
$ pnpm init && pnpm pkg set type=module
$ printf 'autoInstallPeers: false\nstrictPeerDependencies: true\n' >> pnpm-workspace.yaml
$ pnpm add github:honeyglass/adx#<sha> github:honeyglass/utils#<sha> zod
$ pnpm add -D typescript @types/node
```

adx ist in Entwicklung und kommt von GitHub, bis es auf npm veröffentlicht ist. Du nennst es und `@honeyglass/utils` je mit dem vollen sha eines Commits. adx braucht utils und `zod` neben sich. Die zwei Einstellungen lassen die Installation mit "missing peer @honeyglass/utils" abbrechen, wenn utils fehlt, statt es selbst von GitHub zu holen.

Node entfernt die Typen und führt die Datei aus. Es prüft sie nicht. Das tut der Compiler, und der braucht eine `tsconfig.json`. Eine Zeile genügt, weil adx die Basis mitliefert:

```json
{ "extends": "@honeyglass/adx/tsconfig.json" }
```

Ein Tool importiert aus `@honeyglass/adx` und, in seinen Tests, aus `@honeyglass/adx/test`. Das Paket exportiert auch `@honeyglass/adx/node`, den internen Adapter von adx zu Node, den seine eigenen Tests nutzen. Er gehört nicht zur API und kann sich ohne Ankündigung ändern.

### Ein Tool, eine Datei

Die zwei Blöcke unten sind zusammen eine Datei, `hello.ts`. Zuerst das Tool. Sein einziger Befehl steht in `commands`, der Tabelle der Befehle des Tools:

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

Und die Zeile, die einen Aufruf ausführt:

```ts
if (import.meta.main) await hello.main();
```

Neben der `package.json` sind diese zwei Dateien das ganze Tool: `hello.ts` und `tsconfig.json`.

### Ausführen

Am Terminal:

```console
$ node hello.ts greet --name Ada
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  greeting  Hello, Ada!
```

In einer Pipe zu einem anderen Programm antwortet derselbe Aufruf mit JSON:

```console
$ node hello.ts greet --name Ada | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}
```

Der Aufruf mit zwei Fehlern wird mit beiden abgelehnt. So sieht eine Person die Ablehnung:

```console
$ node hello.ts greet --nmae Ada again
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

  code     UNEXPECTED_ARGUMENT
  path     again
  message  greet takes no argument after its options
  hint     Remove the argument, or pass it as the value of an option
  next:
    description  shows what greet takes
    command      hello schema greet
$ echo $?
1
```

Das Tool allein sagt einem Neuling, wo er anfängt:

```console
$ node hello.ts
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  hello 0.1.0: greets people

  Commands:
    hello greet   greets one person

next:
  description  shows every command and its input
  command      hello schema
```

Der Rest dieser Anleitung schreibt `hello` für `node hello.ts`. [Wie wird ein Tool ausgeliefert und gestartet?](#7-faq) zeigt, wie es in den Pfad kommt.

### Was gerade passiert ist

1. `read` hat einen Befehl gemacht, der nur liest, und der Schlüssel `greet` in `commands` ist das Wort, das ihn aufruft. Seine Eingabe ist ein Zod-Schema. `.describe()` gibt jedem Feld den Text, den `schema` und `--help` ausgeben.
2. `run` bekommt die geprüfte Eingabe. Ihr Typ, `{ name: string }`, kommt aus dem Schema. Du schreibst ihn nie. Schreibst du `({ nmae })`, lehnt der Compiler es ab.
3. adx hat aus dem Feld `name` die Option `--name` gemacht. Ein Feld ohne `.optional()` oder `.default()` ist Pflicht. Dieselbe Eingabe geht auch als Ganzes hinein, als `--input '{"name":"Ada"}'`.
4. `output` ist das Schema der Antwort. Deine Funktion hat einen Wert zurückgegeben, und adx hat ihn an `output` geprüft und geschrieben: am Terminal als Text mit denselben Schlüsseln wie das JSON, den Kopf zuerst, ohne einen Block, der nichts enthält; ein JSON-Dokument in der Pipe. Dein Code schreibt nie selbst auf stdout.
5. Der fehlerhafte Aufruf hat deine Funktion nie erreicht. adx hat jedes Argument gelesen, jeden Fehler gesammelt und alle zusammen mit Exit-Code 1 beantwortet.
6. `example` ist eine gültige Eingabe, typisiert durch dasselbe Schema. adx prüft sie beim Start, gibt sie in `hello schema greet` aus, und das Testkit nutzt sie als Aufruf, der gelingen muss.
7. `import.meta.main` ist nur wahr, wenn Node diese Datei startet. So kann ein Test `hello` importieren, ohne es auszuführen.

## 3. Grundlagen

Dieses Kapitel erweitert `hello` um je eine Fähigkeit. Jeder Abschnitt zeigt nur den neuen Teil. Jeder Name von adx im Code, etwa `id` oder `root`, ist ein Import aus `@honeyglass/adx`.

### Ein Befehl, der liest

`read` nimmt eine Funktion von der Eingabe zur Ausgabe. Hier lernt `greet` drei Sprachen. Der Befehl zieht aus der Tabelle in eine Konstante, damit spätere Abschnitte ihn nennen können:

```ts
const hellos = { en: 'Hello', de: 'Hallo', eo: 'Saluton' };

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang }) => ({ greeting: `${hellos[lang]}, ${name}!` }),
  text: result => result.greeting,
});
```

Das Tool listet die Konstante unter dem Wort, das sie aufruft. `{ greet }` ist die Kurzschreibweise für `{ greet: greet }`:

```ts
commands: { greet },
```

- `read` gibt den Befehl zurück. Die Konstante ist sein Handle: Spätere Abschnitte nennen den Befehl über ihn, in nächsten Schritten und in Tests.
- Das Schema steht im Befehl, dort, wo du es liest. Ein Schema, das mehrere Befehle lesen, bekommt einen eigenen Namen.
- `lang` hat einen Standardwert. Darum sieht `run` immer einen der drei Codes, während `example` das Feld weglassen darf. adx typisiert `example` nach dem, was ein Aufrufer schreibt, und `run` nach dem, was das Schema antwortet.
- `example` ist Pflicht, sobald die Eingabe ein Pflichtfeld hat, hier `name`, denn das Test-Kit prüft den Befehl damit. Ohne `example` kompiliert der Befehl nicht: Der Compiler meldet `Property 'example' is missing`.
- `text` legt den Text des Ergebnisses am Terminal fest, unter dem Kopf. Ohne `text` gibt adx jedes Feld in einer Zeile aus.

```console
$ hello greet --name Ada --lang de
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  Hallo, Ada!
$ hello greet --input '{"name":"Ada","lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
```

Optionen und `--input` gehen in einem Aufruf zusammen. Beide füllen dasselbe Objekt. So kann ein Agent JSON an einen Befehl anhängen, den das Tool vorgeschlagen hat, ohne ihn umzuschreiben. Ein Feld, das beide geben, wird abgelehnt:

```console
$ hello greet --name Ada --input '{"lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
$ hello greet --name Ada --input '{"name":"Bob"}' | jq -r '.issues[0].code'
REPEATED_OPTION
```

Jedes Programm kann fragen, was der Befehl annimmt:

```console
$ hello schema greet | jq -c '.result.input.required'
["name"]
$ hello schema greet | jq -c '.result.input.properties.lang.enum'
["en","de","eo"]
```

adx gibt das JSON Schema desselben Zod-Objekts aus, mit dem es prüft. So weichen die beiden nie voneinander ab. Ein unbekanntes Feld wird abgelehnt, nie verworfen. Ein `z.string()` nimmt eine sichtbare Zeile. Für Text mit Zeilenumbrüchen gibt es das Schema `multiline()` von adx.

### Optionen und ihre Werte

Sag adx, woher die Werte einer Option kommen, und drei Dinge folgen. Die Option ohne Wert listet sie. Ein Wert außerhalb der Liste wird abgelehnt. Die Ablehnung nennt den Befehl, der sie listet.

Eine feste Liste ist ein `z.enum`, wie `lang` oben. Mehr ist nicht zu schreiben:

```console
$ hello greet --lang
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  option  lang
  values  en, de, eo
$ hello greet --name Ada --lang xx | jq -c '.issues[0] | {code, command: .next[0].command}'
{"code":"NOT_IN_LIST","command":"hello greet --name Ada --lang"}
```

Eine Liste, die erst bei Bedarf berechnet wird, ist eine Funktion. Angenommen, `hello` wächst auf 42 Sprachen, die in einer Tabelle im Code stehen:

```ts
const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  // ...and 38 more
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);
```

Eine Quelle ist eine Funktion, die mit den möglichen Werten antwortet. Jeder hat einen `value` und kann eine `description` haben:

```ts
const languageValues = () => LANGUAGES.map(l => ({ value: l.code, description: l.name }));
```

`lang` wird im Schema ein einfacher String, und `values` des Befehls nennt seine Quelle:

```ts
lang: z.string().default('en').describe('the language code'),
```

```ts
values: { lang: languageValues },
```

Die Schlüssel von `values` sind Felder der Eingabe. `values: { lnag: languageValues }` kompiliert nicht. Eine Quelle bekommt die Eingabe des Aufrufs, soweit sie bekannt ist. So kann eine Liste von einem anderen Feld abhängen. Der [Tracker](#eine-remote-api-einbinden) zeigt das.

Eine Quelle darf den Aufruf mit den Problemen ablehnen, die sie am Listen hindern. Sie bekommt `refuse` als zweites Argument, wie ein Handler, und gibt `refuse(...issues)` zurück. adx beantwortet diese Ablehnung als Ablehnung des Aufrufs, für die Option ohne Wert und für einen Wert, den es prüft, mit der Aktion ihres ersten Problems. Die Teams von `tracker` gehören zu dem Projekt, das ein Aufruf nennt, und ihre Quelle lehnt mit dem ab, was das Listen für dieses Projekt verhindert, etwa `PROJECT_ARCHIVED`:

```ts
const all = await api.get(['projects', project, 'teams'], Named, { on: { 410: undefined } });
if (all === undefined) return refuse(archived.at('project', `${project} is archived`));
```

Ein solches Problem am Feld, dessen Quelle abgelehnt hat, nennt keinen Aufruf, der dieses Feld listet, denn dieser Aufruf würde wieder ablehnen.

### Falsche Eingaben mit einem Hinweis ablehnen

Manche Prüfungen brauchen dein Wissen. Hier bekommt `greet` eine zweite Option, und nicht jede Sprache hat eine förmliche Begrüßung:

```ts
style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
```

Lege einen Code einmal an, mit seiner Aktion und einem Hinweis, und lehne damit ab, wo er zutrifft:

```ts
const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
```

```ts
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
```

Die Aktion sagt dem Aufrufer, was als Nächstes zu tun ist:

| Aktion  | Exit | Bedeutung                                     |
| :------ | :--- | :-------------------------------------------- |
| `none`  | 0    | der Aufruf ist gelungen: lies result und next |
| `fix`   | 1    | der Aufrufer ändert die Eingabe               |
| `ask`   | 1    | nur die Person kann es lösen                  |
| `retry` | 1    | ein späterer Aufruf kann gelingen             |
| `bug`   | 2    | das Tool ist kaputt                           |

Jeder Handler bekommt `(input, ctx)`. Die Eingabe steht vorn, und `ctx` hält, was dieser Handler nutzen darf. Hier ist das `refuse`. `run` gibt entweder seine Antwort oder eine Ablehnung zurück, und `.at()` nennt das Feld:

```ts
run: ({ name, lang, style }, { refuse }) => {
  if (name.trim() === '') return refuse(blankName.at('name', 'The name holds no letter'));
  const l = byCode(lang);
  if (l === undefined)
    throw new RefusalError({
      kind: 'bug',
      step: 'greet',
      reason: `no language ${lang}, though adx checked it against its list`,
      next: 'report the bug to the maintainer of hello',
      state: 'Nothing was greeted.',
    });
  if (style === 'formal' && l.formal === undefined)
    return refuse(noFormal.at('style', `${l.name} has no formal greeting`));
  const word = style === 'formal' ? l.formal : l.hello;
  return { greeting: `${word}, ${name}!` };
},
```

```console
$ hello greet --name Ada --lang eo --style formal | jq -c '.action, .issues[0].message'
"fix"
"Esperanto has no formal greeting"
```

- Das Feld wird geprüft. Eine Ablehnung an `'styl'` kompiliert nicht, und der Compiler meldet sie in der Zeile des Tippfehlers.
- Das zweite Argument von `.at()` ist die Meldung: Sie sagt, was in diesem Aufruf falsch ist, und der Hinweis des Codes sagt, was zu tun ist. Eine Ablehnung ohne Meldung kompiliert nicht, und aus einem Tool ohne Typen antwortet sie statt des Problems einen `DECLARATION`-Bug. Eine Stelle, die weder Feld noch Pfad noch Root ist, kompiliert ebenfalls nicht, und aus einem Tool ohne Typen antwortet auch sie einen `DECLARATION`-Bug.
- adx hat ein unbekanntes `lang` schon vor `run` abgelehnt, weil `lang` eine Quelle hat. Der Compiler kann das nicht wissen. Darum wirft der Code in dem Zweig, den adx schon ausgeschlossen hat. Er wirft einen `RefusalError` der Aktion `bug` aus `@honeyglass/utils/ts`, nie einen nackten `Error`, damit die Antwort sagt, wer als Nächstes handelt: Exit 2, Aktion `bug`.
- Eine Ablehnung, die kein Feld betrifft, etwa ein abgeschaltetes Konto, nutzt `.issue(message)` statt `.at()`. Sie hat keinen `path`. Der [Tracker](#eine-remote-api-einbinden) zeigt eine.
- Eine Ablehnung eines Verzeichnisses, das kein Feld nennt, etwa eines Datenverzeichnisses ohne Freund, steht an seinem Root: `.at(home, 'The data directory holds no friend')`. Ihr `path` ist der Name des Roots, `home`. Ein Handler bekommt keinen Pfad eines Roots, darum beendet adx die Meldung mit dem Verzeichnis des Aufrufs: "The data directory holds no friend, in /Users/ada/.hello".
- Ein Feld, das eine Liste oder ein Objekt hält, lässt sich an einem Teil davon ablehnen. `.at()` nimmt dann eine Liste, die mit dem Feld beginnt. [Eine Eingabe mit Teilen](#eine-eingabe-mit-teilen) zeigt es.
- Eine reine Funktion, die kein Feld kennt, etwa die Prüfung einer gespeicherten Datei, erhebt ihr Problem mit `.issue(message)` oder an einer Stelle in der Datei. Der Handler setzt es, sobald er das Feld kennt, mit `.at`, dem Wort, das ein Code hat: `issue.at(['profile', ...(issue.path ?? [])])` antwortet das Problem an `profile.blocks.nobody`, so wie `.at()` des Codes es gemacht hätte. `issue.at` nimmt die Stellen, die `.at()` des Codes nimmt, ein Feld, einen Pfad oder einen Root, und keine Meldung, weil das Problem eine hat. Ein Pfad, den das Problem hatte, wird ersetzt, und ein Problem an einem Root steht dann allein am Feld.
- `issueAnswer(issue)` antwortet ein Problem so, wie die Antwort es schreibt, `{ code, path, message, hint, next }`, für ein Tool, das Probleme in einer erfolgreichen Antwort zeigt, etwa die Funde eines Linters.

> [!WARNING]
> `issueAnswer(issue)` schreibt einen Schritt für die Person so, wie er dasteht. Ein Problem, dessen Schritt einen Befehl nennt, etwa `language.step()`, oder `schema`, wird als `DECLARATION`-Bug abgelehnt: Nur ein Aufruf des Tools schreibt diese Zeile.

Wird ein Code an einem Feld mit einer Quelle ausgelöst, gibt adx dem Problem für dich einen Schritt in seinem `next`: den Aufruf, der die Werte des Feldes listet. Das tut es für ein Problem am Feld selbst und an einem Eintrag eines Feldes, das eine Liste hält, denn die Liste sagt, was jeder Eintrag sein darf. Ein Problem an einem tieferen Teil bekommt keinen: Die Liste hilft dort nicht. [Befehle, die adx nennt](#6-was-jedes-tool-bekommt) sagt, was ein solcher Befehl mitträgt.

Eine Regel, die das Schema nicht ausdrücken kann, oder eine über mehrere Felder steht ebenfalls im Handler, vor seiner Arbeit: Die erste Zeile von `run` lehnt einen Namen ohne Buchstaben ab. Ein `refuse` nimmt alle Probleme auf einmal, also antwortet eine Regel, die mehrere Fehler findet, sie alle in einer Antwort.

adx prüft in Schichten: die Argumente, dann das Schema, dann jeden Wert gegen seine Liste, dann dein Handler. Jede Schicht sammelt alle ihre Probleme, und eine spätere Schicht läuft nur, wenn die früheren bestanden sind.

Netzwerk- und Dateisystemfehler brauchen keinen Code von dir, und kein `try`. adx ordnet sie einer Aktion zu (siehe [Fehler, die du nicht zugeordnet hast](#6-was-jedes-tool-bekommt)).

### Ein Befehl, der eine lange Liste liefert

Eine Liste kann ohne Ende wachsen, und jede Zeile, die ein Agent liest, nimmt Platz, den er für die Aufgabe braucht. Darum antwortet ein `list` mit einer Kurzform: den wenigen Feldern, die jeder Eintrag als Standard zeigt. Der Aufrufer nennt weitere Felder mit `--fields`, und lange Listen kommen in Seiten.

```ts
const Language = z.object({
  code: id().describe('the language code, such as de'),
  name: z.string().describe('the language in English'),
  hello: z.string().describe('the casual greeting'),
  formal: z.string().optional().describe('the formal greeting'),
});
```

```ts
const languages = list({
  description: 'lists the languages hello speaks',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 10,
  run: (_, { page }) => paged(LANGUAGES, page),
});
```

- `id()` ist ein Name aus Buchstaben, Ziffern, `-` und `_`. Er ist sicher in einem Pfad und in einer URL, und adx lehnt alles andere ab.
- `key` ist das Feld, das einen Eintrag benennt. adx stellt es in der Kurzform immer an die erste Stelle.
- `fields` listet die weiteren Felder der Kurzform. Beide nennen Felder von `Language`: `fields: ['nmae']` kompiliert nicht.
- Der `ctx` einer Liste hält `page`. `paged` schneidet eine Seite aus einem ganzen Array.
- Ein Befehl ohne Eingabe, wie `languages`, lässt `input` und `example` weg.
- Die Konstante einer Liste heißt nach dem, was sie listet, hier `languages`, denn `list` ist schon die Funktion.

```console
$ hello languages | jq -c '.result.items[0], .result.total'
{"code":"ar","name":"Arabic"}
42
$ hello languages | jq -c '.next[]'
{"description":"the following page","command":"hello languages --cursor 10"}
{"description":"shows one language in full","command":"hello language","requires":["lang"]}
```

Der zweite Schritt kommt von dem Befehl, der einen Eintrag zeigt. `detailOf(languages)` ist eine Quelle: Sie sagt, dass das Feld `lang` einen Schlüssel dieser Liste nimmt und dass dieser Befehl einen Eintrag ganz zeigt.

```ts
const noLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');
```

```ts
const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: id().describe('the language code') }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  output: Language,
  run: ({ lang }, { refuse }) =>
    byCode(lang) ?? refuse(noLanguage.at('lang', `hello speaks no language ${lang}`)),
});
```

Drei Tatsachen prüft adx beim Start: Eine Liste, deren Kurzform ein Feld verbirgt, braucht genau einen solchen Befehl, jedes `id()`-Feld braucht eine Quelle, und die Liste, die ein `keyOf` oder `detailOf` nennt, steht in den `commands` des Tools. So hat jeder Name in deinem Tool einen Befehl, der die echten Namen listet.

Nenne die Felder, die du willst, und jedes kommt ganz zurück:

```console
$ hello languages --fields code,formal | jq -c '.result.items[0]'
{"code":"ar","formal":"As-salamu alaykum"}
$ hello languages --fields | jq -c '[.result.values[].value]'
["code","name","hello","formal"]
```

`--cursor` nimmt den `nextCursor` der vorigen Antwort. Sein Wert ist keine Seitenzahl: Die Liste oder ihr Server hat ihn gewählt, also gibt ein Agent ihn weiter, wie er kam. Ein Handler, der auf seinem eigenen Server blättert, liest `page.cursor` und `page.size` und gibt `{ items, nextCursor, total }` zurück. Ein fehlendes `nextCursor` beendet die Liste. Der [Tracker](#eine-remote-api-einbinden) macht das so.

### Ein Befehl, der etwas ändert

Ein `effect` nimmt eine Gruppe `plan`: `output` deklariert, was der Probelauf antwortet, und die Funktion `run` berechnet es. `run` führt jede Prüfung aus, merkt die Dateien vor, die zu schreiben sind, und antwortet, was geschehen wird. adx schreibt die vorgemerkten Dateien, nachdem `run` zurückgekehrt ist. Im Probelauf schreibt adx nichts.

`hello` lernt, sich Freunde und ihre Sprache zu merken, eine Datei pro Freund. Die Dateien liegen in einem Root: einem Verzeichnis, das das Tool nutzen darf. Lege ihn an und liste ihn im Tool:

```ts
const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
```

```ts
roots: [home],
```

`envDir` leitet den Ort aus dem Namen des Tools ab: `~/.hello`. Zwei Helfer nennen die Datei eines Freundes und die Freunde, die es gibt:

```ts
const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { label: 'friend' })).map(f => f.stem);
```

```ts
const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});
```

Die Tabelle listet den Befehl in einer Gruppe. Eine Gruppe ist eine Tabelle in der Tabelle:

```ts
commands: {
  friends: { add },
},
```

- `files.write` merkt eine Datei vor und antwortet `{ file, bytes, replaces }`. Das ist auch die Antwort des Befehls, daher ist sein `plan.output` `Written`, das Schema, das adx für diese Antwort exportiert.
- `existing` ist die Quelle für einen neuen Namen. Ein neuer Name hat keine Liste gültiger Werte, aber eine Liste der schon vorhandenen Namen. `existing` antwortet mit diesen, wenn `--name` ohne Wert kommt. Es lehnt nichts ab.
- Die Gruppe macht den Aufruf `hello friends add`, und `hello friends` allein listet ihre Befehle.

```console
$ hello friends add --name ada --lang de --dry-run | jq -c '.code, .result'
"PLANNED"
{"file":"friends/ada.json","bytes":26,"replaces":false}
$ hello friends add --name ada --lang de --dry-run | jq -r '.next[0].command'
hello friends add --name ada --lang de
```

```console
$ hello friends add --name ada --lang de
ok      true
code    APPLIED
action  none
state   Written: friends/ada.json.

result:
  file      friends/ada.json
  bytes     26
  replaces  false
```

Der Probelauf und der echte Lauf antworten mit denselben Feldern in `result`. Sie unterscheiden sich in `code`, `state` und `next`: Der Probelauf antwortet mit `PLANNED`, `Nothing was changed.` und dem Schritt, der denselben Aufruf echt ausführt; der echte Lauf antwortet mit `APPLIED`, `Written: friends/ada.json.` und keinem Schritt. adx gibt `--dry-run` jedem `effect`, für jede Kombination von Argumenten, und es lässt sich nicht abschalten. Befehle aus `read` und `list` lehnen es ab wie jede unbekannte Option.

Derselbe Aufruf noch einmal schreibt nichts. Die Datei enthält diese Bytes schon, also kann nichts verloren gehen, und der Aufruf braucht kein `--replace`. Die Antwort meldet `unchanged: true`, auch im Probelauf. Der echte Lauf antwortet trotzdem `code: APPLIED` und `state: Nothing was changed.`, weil die Datei danach im gewünschten Zustand ist:

```console
$ hello friends add --name ada --lang de | jq -c '.result'
{"file":"friends/ada.json","bytes":26,"replaces":false,"unchanged":true}
```

Ein Aufruf, der anderen Inhalt unter denselben Namen schreibt, wird abgelehnt, weil die Datei jetzt existiert. Ob eine Datei ersetzt wird, entscheidet allein der Schreibvorgang. Die Ablehnung kommt schon in `plan`, also zeigt sie auch ein Probelauf:

```console
$ hello friends add --name ada --lang en | jq -c '.issues[0] | {code, hint}'
{"code":"ALREADY_EXISTS","hint":"add --replace to replace friends/ada.json"}
$ hello friends add --name ada --lang en | jq -r '.issues[0].next[0].command'
hello friends add --name ada --lang en --replace --dry-run
```

Der Befehl ist ein Probelauf. Er zeigt, was das Ersetzen ändert, bevor etwas überschrieben wird:

```console
$ hello friends add --name ada --lang en --replace --dry-run
ok      true
code    PLANNED
action  none
state   Nothing was changed.

result:
  file      friends/ada.json
  bytes     26
  replaces  true
  changes   {"added":[],"changed":["lang"],"removed":[],"more":0}

next:
  description  the same call for real
  command      hello friends add --name ada --lang en --replace
```

Ohne `--dry-run` ersetzt derselbe Aufruf die Datei. Ob ein Agent die Daten der Person ersetzen darf, sagt sein Skill. Die meisten Skills fragen zuerst die Person.

Jeder Effekt nimmt `--replace`. Ein Aufruf mit `--replace` auf einen neuen Namen geht durch. Ein Aufruf mit `--replace`, dessen Plan kein `files.write` vormerkt, wird mit `UNKNOWN_OPTION` abgelehnt. Ein Effekt, der nie eine Datei ersetzt, schaltet die Option mit `replace: false` ab. `schema` listet sie dann nicht. Schreibt ein solcher Befehl doch über eine vorhandene Datei, lautet der Hinweis "pick another name", nie "add --replace". Eine Datei, die das Tool aus seinen Daten neu baut, braucht gar kein `--replace`: siehe [Eine Datei, die das Tool neu baut](#eine-datei-die-das-tool-neu-baut).

Ein Effekt, der etwas sendet, etwa eine Anfrage an einen Server, bekommt eine zweite Gruppe, `apply`: `output` deklariert, was das Senden hinzufügt, die Funktion `run` sendet, und `verify` nennt den Aufruf, der zeigt, ob das Senden gewirkt hat. Im Probelauf läuft nur `plan`. Der [Tracker](#eine-remote-api-einbinden) zeigt das.

### Nächste Schritte

Ein Erfolg kann nennen, was folgt. Ein Schritt entsteht aus einem Befehls-Handle und einer Teileingabe. Darum kann er nur einen echten Befehl nennen, mit Feldern, die dieser Befehl hat. `next` bekommt das Ergebnis und die Eingabe:

```ts
next: (_, friend) => [greet.step({ lang: friend.lang })],
```

```console
$ hello friends add --name bob --lang de | jq -c '.next[0]'
{"description":"greets one person","command":"hello greet --lang de","requires":["name"]}
```

- adx leitet `requires` ab: die Pflichtfelder von `greet`, die der Schritt offen lässt.
- `.requires('style')` schreibst du nur für ein optionales Feld, das der Schritt noch braucht. Es nimmt Felder des Zielbefehls: `.requires('nmae')` kompiliert nicht.
- adx setzt jeden Wert für die Shell in Anführungszeichen. Einen Schritt macht `command.step(input)`, `schema.step(name)` oder `step(text)`, also gibt es den Befehl, und seine Optionen passen zu seinen Feldern; ob der Aufruf gelingt, entscheidet sich, wenn er läuft. Ein Schritt von Hand, dort übergeben, wo die Typen nicht hinsehen, ist ein `DECLARATION`-Fehler.
- `next` läuft nur nach einem echten Lauf. Ein Probelauf antwortet mit dem Schritt, der denselben Aufruf echt ausführt.

Lass die Schritte den Tatsachen der Antwort folgen, und gib keinen zurück, wenn nichts folgt. Ein Schritt für die Person, etwa ein Upload von Hand, ist `step('upload the file in the web console')`: Er hat eine `description` und kein `command`.

Auch ein Problem kann einen Schritt tragen, in seinem `next`. `.next()` gibt dem Problem einen Schritt, der weiterhilft; jeder Aufruf hängt einen hinter die anderen. Hier zeigt das Problem von `greet` auf die Sprache:

```ts
.next(language.step({ lang: l.code })),
```

```console
$ hello greet --name Ada --lang eo --style formal | jq -r '.issues[0].next[0].command'
hello language --lang eo
```

`language` wird in der Datei weiter unten angelegt als `greet`. Das geht, weil `run` es erst nutzt, wenn es läuft.

Die ersten Schritte des Tools selbst kommen aus `start`, einer Eigenschaft des Tools. Die Befehle stehen über dem Tool. So kann `start` sie nennen, und es kann das Datenverzeichnis lesen:

```ts
start: async () => {
  const friends = await friendNames();
  return friends.length === 0 ? [add.step()] : [greet.step()];
},
```

Ist noch kein Freund gespeichert, legt der erste Schritt einen an:

```console
$ hello | jq -c '.next[0]'
{"description":"remembers a friend","command":"hello friends add","requires":["name","lang"]}
```

Ohne `start` nennt die Startantwort die Befehle und den Schritt zu `schema`.

### Das Tool erklärt sich selbst

Ein Tool auf adx enthält keinen Anleitungstext und keinen freien Hilfetext. Ein Agent lernt es aus vier Antworten, die alle aus deinen Deklarationen entstehen:

- Das Tool allein nennt seine Befehle und die ersten Schritte (`start`).
- `hello schema` nennt das Tool wie die Startantwort, mit Name, Version, Beschreibung und Skill, dann jeden Befehl, jeden Code mit Aktion und Hinweis, und was jede Aktion vom Aufrufer verlangt.
- Jeder Erfolg nennt seine nächsten Schritte.
- Jede Ablehnung nennt die Lösung und einen Befehl, der weiterhilft.

```console
$ hello schema | jq -c '.result.actions.ask, .result.codes[0]'
{"exitCode":1,"description":"only the person can solve it: stop and ask"}
{"code":"UNKNOWN_COMMAND","action":"fix","hint":"Use a command the tool lists"}
```

`hello schema greet` zeigt, was ein Befehl nimmt. Seine `options` listen, was ein Aufruf geben kann: Ein Eintrag mit `field` ist ein Feld der Eingabe, `global` markiert ein globales Feld und `lists` eines, dessen Option allein seine Werte listet. Ein Feld, das nur `--input` nimmt, hat `field` und keine `option`. `fields` nennt nur Felder der Ausgabe: die, die `--fields` nimmt, und `listing.fields`, die Kurzform einer Liste. `hello greet --help` antwortet mit demselben JSON wie `hello schema greet`; am Terminal gibt es stattdessen einen Text für Menschen aus: den Befehl mit seiner Beschreibung, die Optionen mit dem, was jede nimmt, und das Beispiel.

Was kein Schritt ist, gehört in einen Agent-Skill: wann man das Tool nutzt, der Ablauf einer typischen Aufgabe, wann man anhält und die Person fragt. Ein Skill ist ein Markdown-Handbuch für Agenten. Er ist die eine Agent-DX-Regel, die adx nicht einbaut: Der Skill gehört dir, und das Tool öffnet ihn nie, bettet ihn nie ein und gibt ihn nie aus.

Ein Tool kann seinen Skill mit `skill` nennen, mit dem Namen des Skills: Kleinbuchstaben, Ziffern und Bindestriche, ab einem Buchstaben oder einer Ziffer, höchstens 64 Zeichen, wie Claude Code Skills benennt. Jede andere Form ist beim Start ein `DECLARATION`-Fehler. Ebenso jeder andere Name des Tools ohne seine Form, denn die Namen landen in Pfaden und Befehlszeilen: Der Name des Tools hat die Form eines Skill-Namens, ein Root und eine Datenart sind Buchstaben, Ziffern und `-`, ein Code ist Großbuchstaben, Ziffern und `_`, und eine Variable Buchstaben, Ziffern und `_`, keine Ziffer zuerst. Die Version ist ein Token nach RFC 9110, etwa `0.1.0` oder `2.1.0-rc.1`: Buchstaben, Ziffern und ``!#$%&'*+-.^_`|~``, kein Leerzeichen, denn jede Anfrage nennt sie in `user-agent`. Kein Root heißt wie eine Option von adx, etwa `input`, die er verdecken würde. Der Skill liegt, wo Claude Code ihn sucht, in `~/.claude/skills/<name>/SKILL.md`, und die eigene Installation des Tools legt ihn dorthin. Das ist das Tool dieses Kapitels im Ganzen. `count` ist ein weiterer Befehl der Gruppe `friends`: Er zählt die Freunde.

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

```console
$ hello | jq -c '.result | {name, skill}'
{"name":"hello","skill":"hello"}
```

Ohne `skill` zeigen die Startantwort und `schema` `"skill": null`, und nichts wird geprüft. Mit `skill` nennt der Test die `SKILL.md` des Repositorys in `samples.skillFile`, relativ zum Arbeitsverzeichnis des Tests; ein Test, der keine nennt, fällt durch die Prüfung. Das Testkit kopiert die Datei in ein Scratch-Home nach `.claude/skills/<name>/SKILL.md`, findet sie dort über ihren Namen, liest ihren Anfang und prüft zwei Tatsachen: Die Datei existiert, und sie ist ein Skill. Das heißt, sie beginnt mit einem Frontmatter, das `name` und `description` hat:

```markdown
---
name: hello
description: Greets people in their language. Use it when the user wants a greeting.
---
```

Das Testkit liest die Befehle, Optionen und Codes in der Datei nicht. Willst du einen Test, der das Handbuch gegen das Tool prüft, schreibst du ihn selbst.

## 4. Das Datenverzeichnis

Ein Tool speichert Daten, damit ein späterer Aufruf sie wiederfindet. Das kann der nächste Befehl sein, eine neue Sitzung oder die Person. Für einen Agenten ist das Datenverzeichnis oft das Einzige, was von einer Sitzung zur nächsten bleibt: Es hält gespeicherte Abfragen, Vorlagen oder Profile.

Viele Tools brauchen kein Datenverzeichnis. Ein Linter liest Code und antwortet. Ein Tool, das nur einen Server fragt, hält seine Daten auf dem Server. Lass das Datenverzeichnis weg, wenn dein Tool nichts für später speichert.

### Wo das Verzeichnis liegt

Das Verzeichnis ist ein Root aus `envDir`, einmal angelegt und in `roots` gelistet:

```ts
const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
```

- adx leitet den Ort aus dem Namen des Tools ab: `hello` hält seine Daten in `~/.hello`. `~` ist auf jedem System das Home-Verzeichnis. Unter Windows ist das Verzeichnis also `C:\Users\<name>\.hello`.
- Ein zweites Argument setzt einen eigenen Ort, etwa `envDir('NOTES_HOME', '~/notes')`.
- adx trennt Einstellungen nicht von sich aus von Daten, und es liest keine `XDG_*`-Variable und kein `%APPDATA%`.
- Das Standardverzeichnis darf fehlen. Es gilt dann als leer. Ein Lesebefehl und ein Probelauf legen nichts an. Der erste echte Schreibvorgang legt das Verzeichnis an.
- Ein Root muss in `roots` stehen. `schema` listet ihn dann, und das Testkit kann ihn auf ein Testverzeichnis richten.
- `description` sagt, was das Verzeichnis hält, so wie die `description` eines Befehls sagt, was er tut. Sie ist Pflicht: Ein Root ohne `description` kompiliert nicht und ist beim Start ein `DECLARATION`-Fehler. `schema` zeigt sie neben dem Root, mit dem Ort, an dem der Root ohne Verschieben liegt: `~/.hello`, ein eigener Ort, das nächste Verzeichnis mit der Markierungsdatei oder das Arbeitsverzeichnis.
- Ein Feld darf nicht den Namen eines Roots haben, denn ein Problem kann unter seinem Namen an einem Root stehen. Ein solches Feld ist beim Start ein `DECLARATION`-Fehler.

### Das Verzeichnis verschieben

Das Verzeichnis lässt sich auf zwei Wegen verschieben: mit der Variable, die der Root nennt, hier `HELLO_HOME`, und mit einer Option, die wie der Root heißt, hier `--home`. Jeder Befehl des Tools nimmt die Option, und sie lässt sich nicht abschalten. Sind beide gegeben, gewinnt die Option.

Auch das allein aufgerufene Tool nimmt die Option, denn seine ersten Schritte lesen das Verzeichnis. Eine allein aufgerufene Gruppe, `schema` und `--version` antworten in jedem Verzeichnis gleich, also ändert die Option dort nichts. Sie lehnen sie mit einem Problem ab, `UNKNOWN_OPTION`, dessen Meldung sagt, sie wegzulassen:

```console
$ hello --home /tmp/h | jq -r '.next[0].command'
hello greet --home /tmp/h
$ hello friends --home /tmp/h | jq -c '.issues[0] | {code, command: .next[0].command}'
{"code":"UNKNOWN_OPTION","command":"hello friends"}
```

Ist das Verzeichnis nicht das Standardverzeichnis, trägt adx es in jeden Befehl, den es nennt, in einem nächsten Schritt und in einem Problem, auch in den Aufruf des Tools allein. Ein Befehl an eine allein aufgerufene Gruppe nennt keines, denn die Gruppe lehnt die Option ab. adx trägt das Verzeichnis ein, ob die Variable oder die Option es gesetzt hat:

```console
$ HELLO_HOME=/tmp/h hello friends add --name eve --lang de | jq -r '.next[0].command'
hello greet --lang de --home /tmp/h
```

Der Grund: Viele Agenten führen jeden Befehl in einer neuen Shell aus, und eine Variable überlebt nicht von einem Shell-Aufruf zum nächsten. Ohne die Option würde ein genannter Befehl, Wort für Wort befolgt, in den echten Daten landen.

Ein Verzeichnis, das die Variable oder die Option nennt, muss existieren, als absoluter Pfad oder mit `~`. Ein leerer Wert, ein relativer Pfad, eine Datei und ein fehlendes Verzeichnis werden mit `ROOT_NOT_FOUND` abgelehnt, Aktion `ask`, ein Verzeichnis, das das System verweigert, etwa eines unter einem Verzeichnis ohne das Recht, es zu betreten, mit `SYSTEM_REFUSED`, Aktion `ask`. Beide stehen am Root, ihr `path` ist also `home`. adx weicht nie auf `~/.hello` aus.

```console
$ HELLO_HOME= hello friends add --name | jq -r '.issues[0].code'
ROOT_NOT_FOUND
$ hello friends add --name --home /tmp/nope | jq -r '.issues[0].code'
ROOT_NOT_FOUND
```

### Eine Datei ändern mit `files.update`

Manche Befehle sind dazu da, eine Datei zu ändern: ein Bearbeiten, ein Aktualisieren, ein Anhängen. Sie nutzen `files.update`. Es nimmt die Datei, eine Größengrenze für das Lesen und eine Funktion vom alten Text zum neuen:

```ts
const friends = async () => (await friendNames()).map(name => ({ value: name }));
```

`friends edit` nimmt dieselbe Eingabe wie `friends add`. Vier Befehle dieses Kapitels lesen dieses Schema, darum hat es jetzt einen Namen:

```ts
const Friend = z.object({
  name: id().describe("the friend's short name"),
  lang: z.string().describe("the friend's language code"),
});
```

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

- adx liest die Datei selbst und ruft deine Funktion mit ihrem Text auf. `LIMIT` ist deine eigene Zahl, etwa 65.536: Das Lesen hört bei dieser Größe auf.
- `files.update` nimmt kein `--replace`. Darum sagt der Befehl `replace: false`.
- Es legt nie eine Datei an. Fehlt die Datei, lehnt adx mit `FILE_NOT_FOUND` ab, Aktion `fix`. Ein Link, ein Verzeichnis oder eine Spezialdatei an ihrer Stelle ist `NOT_A_FILE`, und nichts ändert sich: `files.update` nimmt kein `--replace` und liest die Datei zuerst.
- Eine Änderung, die den Text antwortet, den die Datei schon enthält, schreibt nichts. Die Antwort meldet dann `replaces: false` und `unchanged: true`, wie bei einem `write` mit denselben Bytes.
- Wie bei `write` kommt die Ablehnung in `plan`, die Antwort zeigt, was sich ändert, und ein Probelauf schreibt nichts.

```console
$ hello friends edit --name ada --lang en --dry-run | jq -c '.result.changes.changed'
["lang"]
```

Welches von beiden ein Befehl nutzt, folgt aus seinem Zweck:

| Der Befehl                         | Nutzt          |
| :--------------------------------- | :------------- |
| fügt hinzu, legt an, speichert     | `files.write`  |
| bearbeitet, aktualisiert, hängt an | `files.update` |

Bekannte CLIs trennen genauso: `docker context create` und `docker context update`, `gh alias set` mit `--clobber`, `git config` mit `--append` und `--replace-all`.

### Eine Datei, die das Tool neu baut

Manche Dateien sind abgeleitet: Das Tool baut sie aus dem neu, was es speichert, etwa einen Export oder ein gebautes Dokument. Jeder Aufruf schreibt eine solche Datei neu. Ein `--replace`, das jeder Aufruf braucht, wird ohne Nachdenken angehängt, und dann schützt es nichts.

`friends export` schreibt die Namen aller Freunde in eine Datei, die andere lesen. Der Befehl sagt `replace: 'always'`:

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

- Jedes `files.write` des Befehls ersetzt eine vorhandene Datei ohne `--replace`. Die Antwort sagt es, wie bei jedem Ersetzen: `replaces: true`, und `changes`. Ein Probelauf antwortet dasselbe, bevor die Datei angefasst wird.
- Der Befehl ist die einzige Stelle, die es sagt. `files.write` nimmt dafür keine Option, und `schema` liest dieselbe Zeile.
- Der Befehl nimmt kein `--replace`, wie mit `replace: false`.
- Es gilt für jede Datei, die der Befehl schreibt. Ein Befehl, der in einem Aufruf eine abgeleitete und eine gepflegte Datei schreibt, kann es nicht nutzen: Teile ihn in zwei Befehle, oder lass ihn hinter `--replace`.
- Es ist nur für abgeleitete Dateien da. Daten, die jemand pflegt, etwa ein Freund, bleiben hinter `--replace`.

```console
$ hello friends export --file public/friends.txt | jq -c '.result | {file, replaces}'
{"file":"public/friends.txt","replaces":true}
$ hello schema friends export | jq -c '.result.replace'
"always"
```

`mode` erklärt [Dateien](#6-was-jedes-tool-bekommt).

### Eine Datei lesen

`home.file(...)` antwortet mit einem `File`. Es hat `path`, `typed`, `exists`, `text(limit)`, `bytes(limit)` und `json(limit, schema)`. `typed` ist der Pfad, wie der Aufrufer ihn getippt hat, für ein Pfadfeld, so kann eine Antwort ihn so nennen; wie dein Code ihn geschrieben hat, für `home.file(...)`; und relativ zum Root, wie `path`, für einen Eintrag, den eine Liste oder ein Durchlauf fand. adx erweitert kein `~`: Das macht eine Shell, also kommt `--from ~/q3.md` als absoluter Pfad an, und `--from '~/q3.md'` nennt ein Verzeichnis `~`. Jedes Lesen nimmt eine Grenze und hört dort auf, und `json` prüft den Inhalt gegen das Schema:

```ts
run: ({ name }) => friendFile(name).json(LIMIT, Friend),
```

`home.file(path, { at, label })` nimmt neben dem Pfad zwei Wörter: `at`, das Feld des Aufrufs, zu dem die Datei gehört, und `label`, das Wort für die Datei in einem Satz. `friendFile` sagt `{ at: 'name', label: 'friend' }`. Jede Ablehnung der Datei steht an diesem Feld, und ihre Meldung nennt das Label: Eine Datei ohne JSON ist `STORED_INVALID` an `name`, "The friend friends/ada.json holds no JSON". Ebenso eine fehlende Datei, ein Fehler des Systems und eine Datei, die existiert. `label` ist Pflicht: Eine Datei ohne es kompiliert nicht und ist beim Aufruf ein `DECLARATION`-Fehler. Ohne `at` steht die Datei an ihrem eigenen Root, wie `{ at: home }` es sagt. adx prüft `at` vor jeder Nutzung der Datei, ob die Nutzung scheitert oder nicht: Es muss ein oberstes Feld des laufenden Befehls sein oder der eigene Root der Datei. Ein Tippfehler, ein anderer Root oder ein Root keines Tools ist ein `DECLARATION`-Fehler.

Ein Pfad bleibt in seinem Root, und ein Lesen folgt keinem Link: Das Lesen eines Links, eines Verzeichnisses oder einer Spezialdatei, etwa einer Pipe, wird mit `NOT_A_FILE` abgelehnt. `exists` ist wahr für alles, was am Pfad steht. Ein Lesen danach trifft einen solchen Eintrag also mit dieser Ablehnung, nie als fehlende Datei. [Dateien](#6-was-jedes-tool-bekommt) in der Referenz hat die Regeln für Links.

### Keine Geheimnisse

adx speichert keine Geheimnisse. Ein Tool liest ein Token aus einer Umgebungsvariable, die es deklariert, etwa `bearer('TRACKER_TOKEN')`. `schema` nennt die Variable, nie ihren Wert. Eine fehlende Variable ist eine Ablehnung der Aktion `ask`: Nur die Person kann ein Token liefern. Ein Token geht nur über `https`, oder über `http` an die Maschine selbst (`localhost`, `127.0.0.1`, `[::1]`). Jede andere `http`-URL einer Remote mit Token wird mit `URL_NOT_ALLOWED` abgelehnt, bevor eine Anfrage hinausgeht; eine, die im Tool fest steht, ist beim Start ein `DECLARATION`-Fehler. Die URL, die eine Variable nennt, etwa `TRACKER_URL`, muss auf dem Host des Fallbacks liegen oder auf einem Host, den das Tool als drittes Argument von `envUrl` aufzählt, etwa `envUrl('TRACKER_URL', 'https://tracker.example.com/api', ['staging.tracker.example.com'])`, mit seinem Port, wenn es nicht der übliche ist. Jeder andere Host wird mit `URL_NOT_ALLOWED` abgelehnt, bevor eine Anfrage hinausgeht, mit Token oder ohne, denn ein Agent kann die Variable bei jedem Aufruf setzen. Unter dem Testkit (`ADX_MOCKS_ONLY`) geht eine Anfrage nur an einen Mock auf `127.0.0.1` und trägt das Token `adx-kit-token`, nie das der Variable: Ein Programm kann das Testkit nicht von einem Aufrufer unterscheiden, der dieselben Variablen setzt, also erreicht ein Geheimnis nie einen Mock oder etwas, das sich als einer ausgibt. Die Anfragen von adx gehen nie über einen Proxy, den die Umgebung nennt, etwa `HTTP_PROXY` mit `NODE_USE_ENV_PROXY`, also erreicht das Token nur den Host der URL. adx hat keinen Schlüsselbund und keinen `login`-Befehl.

### Was noch nicht abgedeckt ist

adx kann eine gespeicherte Datei noch nicht löschen, und es stimmt zwei Aufrufe nicht ab, die dieselbe Datei im selben Moment schreiben. [Bekannte Grenzen](#8-bekannte-grenzen) sagt, was das für ein Tool bedeutet.

[Dateien](#6-was-jedes-tool-bekommt) in der Referenz hat die Einzelheiten: Dateimodi und die Liste der Änderungen. [Gespeicherte Daten, die ihr Format ändern](#gespeicherte-daten-die-ihr-format-ändern) zeigt, wie ein neueres Tool ältere Dateien liest.

## 5. Fortgeschritten

Jeder Anwendungsfall unten ist ein ganzes Tool, Stück für Stück gezeigt.

### Eine Remote-API einbinden

`tracker` liest und erstellt Tickets in einem Ticket-Tracker über dessen JSON-API. Die meisten Aufrufe arbeiten an einem Projekt, hier `checkout-web`.

Vier neue Teile kommen dazu:

- **Ein Remote**: `remote()` bindet das Tool an einen Host. Dein Code liest darüber mit `get`, und jede Serverantwort läuft durch ein Zod-Schema, bevor dein Code sie sieht. Eine Anfrage, die etwas ändert, wird mit `post` gebaut und nur von `act.send` in `apply` gesendet. Ein Probelauf kann sie also nicht senden. Ein Remote für das offene Web liest eine URL, die der Aufruf nennt; [Das offene Web lesen](#eine-remote-api-einbinden) weiter unten zeigt ihn.
- **Eine globale Eingabe**: `global()` deklariert Eingabe, die jeder Befehl teilt, etwa das Projekt. adx trägt sie in jeden Befehl, den es nennt.
- **Eine lange Liste als Quelle**: `detailOf` und `keyOf` richten ein Feld auf `ticket list`, weil es zu viele Ticket-Schlüssel zum Ausgeben gibt.
- **Verzeichnisse**: `tracker` hat sieben Befehle, zu viele, um sie in einer Datei zu lesen. Es ist nach Features geschnitten, und eine Datei hält das Tool.

**Der Aufbau.** adx liest keinen Verzeichnisnamen, keinen Dateinamen und keine Reihenfolge von Importen. Ein Befehl ist ein Wert, und die Tabelle des Tools nimmt ihn, wo immer er liegt. Der Schnitt ist also deiner. Dieser hält eine einfache Regel: Ein Feature-Verzeichnis importiert nur aus `core/` und aus sich selbst, und nur `cli/` fügt Features zusammen.

```text
tracker/
├── bin/tracker.ts          the program: runs the tool
├── cli/tracker.ts          the tool and the table of its commands
├── tickets/                one feature
│   ├── ticket.schema.ts    the schema five commands read
│   ├── list.ts             ticket list
│   ├── show.ts             ticket show
│   ├── create.ts           ticket create
│   ├── schedule.ts         ticket schedule
│   ├── close.ts            ticket close
│   └── stats.ts            stats
├── user/whoami.ts          a second feature: whoami
├── core/tracker.ts         what features share: the server and the project
└── tests/tracker.test.ts   the tests
```

**Was die Features teilen**, liegt in `core/tracker.ts`. Zuerst der Remote, mit seinem Label, den Worten, mit denen eine Meldung ihn nennt, der Variable für seine URL und der Variable für sein Token:

```ts
export const api = remote('tracker', {
  label: 'the tracker',
  url: envUrl('TRACKER_URL', 'https://tracker.example.com/api'),
  auth: bearer('TRACKER_TOKEN'),
});
```

Dann die globale Eingabe. `global()` deklariert sie einmal und antwortet mit den drei Arten von Befehlen, in denen das Projekt in jeden Handler typisiert ist. Die Features nehmen `read`, `list` und `effect` von hier, nicht von adx:

```ts
export const project = global({
  input: z.object({
    project: id().describe('the project key, such as checkout-web'),
  }),
  example: { project: 'checkout-web' },
  values: { project: projects },
});

// read, list and effect, with the project typed into every handler
export const { read, list, effect } = project;
```

`projects` ist die Quelle für die Werte des Projekts. Sie fragt den Server und antwortet mit den möglichen Werten:

```ts
export const Named = z.array(z.object({ name: z.string(), description: z.string().default('') }));

const projects = async () =>
  (await api.get(['projects'], Named)).map(p => ({
    value: p.name,
    description: p.description,
  }));
```

Ein globales Feld nimmt jede Quelle außer `keyOf` und `detailOf`, die dort nicht kompilieren: Eine Liste entsteht vor der globalen Eingabe, also könnte kein Tool mit einer sie listen.

Das `example` von `global()` hält die Werte der globalen Felder für jeden Befehl. Ein Befehl braucht ein eigenes `example` nur für ein eigenes Pflichtfeld, also nennt einer, dessen einziges Pflichtfeld `project` ist, keines.

**Die Serverantwort** ist für ein Ticket ein Schema, das fünf Befehle lesen. Darum hat es einen Namen und eine eigene Datei im Feature, `tickets/ticket.schema.ts`:

```ts
export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});
```

**Die Liste**, in `tickets/list.ts`. Der Server blättert, und der Handler reicht dessen Cursor durch. `project` steht in der Eingabe neben den eigenen Feldern des Befehls. Das Schema einer Seite liest nur dieser Befehl, darum steht es in dieser Datei:

```ts
const TicketListing = z.object({
  items: z.array(Ticket),
  nextCursor: z.string().optional(),
  total: z.number(),
});
```

```ts
export const tickets = list({
  description: 'lists the tickets of a project',
  input: z.object({
    state: z.enum(['open', 'closed']).default('open').describe('open or closed'),
  }),
  item: Ticket,
  key: 'id',
  fields: ['title', 'state'],
  run: ({ project, state }, { page }) => {
    const query = { state, cursor: page.cursor, limit: page.size };
    return api.get(['projects', project, 'tickets'], TicketListing, { query });
  },
});
```

Die Konstante heißt `tickets`, nach dem, was der Befehl listet. Die Tabelle des Tools gibt dem Befehl sein Wort, `list`.

**Der Befehl, der ein Ticket zeigt**, in `tickets/show.ts`:

```ts
const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use a key the list command answers');
```

```ts
export const show = read({
  description: 'shows one ticket in full',
  input: z.object({ id: id().describe('the ticket id') }),
  example: { id: 'CW-112' },
  values: { id: detailOf(tickets) },
  output: Ticket,
  run: async ({ project, id }, { refuse }) => {
    const path = ['projects', project, 'tickets', id];
    const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
    return ticket ?? refuse(noTicket.at('id', `${project} has no ticket ${id}`));
  },
});
```

- Ein Pfad ist ein Array aus Teilen, und adx kodiert jeden. Ein Wert kann der URL nie ein `/` oder ein `?` hinzufügen.
- `on` ordnet einem Status den Wert zu, mit dem `get` dafür antwortet. Mit `{ 404: undefined }` ist die Antwort ein Ticket oder `undefined`. Jeder andere Status kann dort auch stehen, etwa ein 409. Ohne `on` ist ein 404 ein Fehler wie jeder andere.
- `output` ist das Schema der Antwort, und jedes `read` deklariert eines: Der Aufrufer kann die Antwort mit `--fields` kürzen, und `schema` zeigt es. `run` antwortet, was `output` deklariert; adx parst jede Antwort damit, bevor es antwortet, also ist ein Schlüssel, den es nicht deklariert, ein `DECLARATION`-Bug, und ein Default oder eine Transformation darin wirkt.

**Der Befehl, der ein Ticket erstellt**, in `tickets/create.ts`. Er sendet, also hat er `apply` neben `plan`:

```ts
export const create = effect({
  description: 'files a new ticket',
  input: z.object({
    title: z.string().describe('the one-line title'),
    body: multiline().default('').describe('the description, Markdown'),
    label: z.array(z.string()).default([]).describe('a label; may repeat'),
  }),
  example: { title: 'Pay button overlaps the footer', label: ['bug'] },
  values: {
    label: requires(['project'], async ({ project }) => {
      const all = await api.get(['projects', project, 'labels'], Named);
      return all.map(l => ({ value: l.name, description: l.description }));
    }),
  },
  replace: false,
  plan: {
    output: z.object({ project: z.string(), title: z.string(), labels: z.array(z.string()) }),
    run: ({ project, title, label }) => ({ project, title, labels: label }),
  },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ project, title, body, label }, { act }) => {
      const data = { title, body, labels: label };
      const request = api.post(['projects', project, 'tickets'], data);
      return { ticket: await act.send('the new ticket', request, Ticket) };
    },
    verify: () => tickets.step(),
  },
  next: ({ ticket }) => [show.step({ id: ticket.id })],
});
```

- Die Labels gehören zu einem Projekt. Ihre Quelle braucht also immer zuerst das Projekt und nennt es einmal, in `requires(['project'], source)`. Fragt adx die Quelle nach den Labels, während das Projekt fehlt, antwortet es mit `MISSING_VALUE` bei `project`; die Quelle ruft es nur mit dem Projekt auf, also ist `project` dort ein String. Die Quelle steht in `values`, und adx typisiert ihre Eingabe aus dem Befehl: `requires(['projekt'], ...)` kompiliert nicht.
- `plan.run` antwortet, was gesendet wird. Das ist die Antwort des Probelaufs. `plan.output` ist ihr Schema, jeder Effekt deklariert eines, und `plan.run` muss antworten, was es deklariert.
- `apply.run` gibt nur zurück, was der echte Lauf hinzufügt. Der echte Lauf antwortet, was `plan.run` zurückgegeben hat und was `apply.run` zurückgegeben hat, zusammengeführt: alles, was der Probelauf geantwortet hat, und dazu `ticket`. So kann ein Agent, der den Probelauf gelesen hat, die echte Antwort mit demselben Code lesen. `apply.output` deklariert den zweiten Teil, und `apply.run` muss antworten, was es deklariert. Ein Feld steht in `plan.output` oder in `apply.output`, nie in beiden, und `apply.output` nennt jedes Feld, das `apply.run` hinzufügt: Ein Feld, das es nicht nennt, könnte ein geprüftes Feld von `plan.output` ersetzen. `schema` zeigt die Antwort beider Läufe, mit den Schlüsseln von `apply.output` optional.
- `act` gibt es nur im `ctx` von `apply.run`, und adx ruft `apply.run` im Probelauf nie auf. `act` sendet nur. Dateien werden in `plan` vorgemerkt. So kann keine Ablehnung wegen einer Datei nach einem Senden kommen.
- `next` bekommt das zusammengeführte Ergebnis. `ticket` ist also ohne Prüfung da.
- `apply.verify` ist der Schritt, den adx nennt, wenn es nicht wissen kann, was ein gescheiterter Aufruf hinterlassen hat. Ein `apply` ohne `verify` kompiliert nicht.
- `replace: false`: Dieser Befehl schreibt keine Datei, also nimmt er kein `--replace`.

**Das Tool**, in `cli/tracker.ts`, ist die einzige Datei, die jedes Feature sieht:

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

- Das Tool nennt keine globale Eingabe: Es nimmt die, für die seine Befehle gemacht sind, hier `project`, und die gibt jedem Befehl die Option `--project`. Ein Befehl, der ohne sie oder für eine andere globale Eingabe gemacht ist, kompiliert in dieser Tabelle nicht.
- `--help` und `schema` nennen die globalen Felder vor den eigenen eines Befehls, und adx prüft ihre Werte zuerst, also bekommt eine Quelle eines eigenen Feldes ihre geprüften Werte.
- Ein Schlüssel von `commands` ist ein Wort des Aufrufs, und eine Tabelle in der Tabelle ist eine Gruppe: `tracker ticket list`, `tracker ticket show`, `tracker whoami`. Kein Befehl und keine Gruppe oben in der Befehlstabelle darf `schema` heißen: Das eigene `schema` von adx würde sie verdecken. Ein verschachtelter, etwa `tool profile schema`, bleibt erlaubt. Das ist ein `DECLARATION`-Fehler beim Start.
- Ein Verzeichnis und ein Wort sind unabhängig. `stats.ts` liegt in `tickets/`, und sein Aufruf ist `tracker stats`.
- `next` und `after` zeigt das Ende dieses Abschnitts, unter "Ein Schritt über Verzeichnisse hinweg".

Und `bin/tracker.ts` ist das ganze Programm:

```ts
import { tracker } from '../cli/tracker.ts';

await tracker.main();
```

Das Token kommt aus `TRACKER_TOKEN`. Die Person setzt es, und `tracker schema` nennt die Variable, nie ihren Wert. Ein Test richtet `TRACKER_URL` auf einen Mock-Server.

**Tickets auflisten.** Die Kurzform hält den Schlüssel und die zwei Felder, die die Liste genannt hat:

```console
$ tracker ticket list --project checkout-web | jq -c '.result.items[0], .result.total'
{"id":"CW-131","title":"Coupon field accepts expired codes","state":"open"}
73
$ tracker ticket list --project checkout-web | jq -r '.next[].command'
tracker ticket list --project checkout-web --cursor eyJvIjo1MH0
tracker ticket show --project checkout-web
```

Der zweite Schritt braucht noch den Schlüssel: Sein `requires` ist `["id"]`.

**Ein Ticket, auf zwei Felder gekürzt.** `ticket show` hat ein `output`, also nimmt es `--fields`:

```console
$ tracker ticket show --project checkout-web --id CW-131 --fields title,state | jq -c '.result'
{"title":"Coupon field accepts expired codes","state":"open"}
```

**Ein Schlüssel, den es nicht gibt.** Dein Code hat nur mit `TICKET_NOT_FOUND` an `id` abgelehnt. Weil `id` eine Quelle hat, fügt adx den Listenbefehl hinzu, mit dem Projekt des Aufrufs:

```console
$ tracker ticket show --project checkout-web --id CW-999 | jq -c '.issues[0] | {code, command: .next[0].command}'
{"code":"TICKET_NOT_FOUND","command":"tracker ticket list --project checkout-web"}
```

`tracker ticket show --project checkout-web --id`, mit leerem Schlüssel, antwortet mit demselben `command` und dem Code `MISSING_VALUE`. 73 Schlüssel sind zu viele zum Ausgeben, also zeigt adx auf die Liste.

**Labels brauchen zuerst das Projekt.** Die Label-Quelle steht in `requires(['project'], ...)`, und der Aufruf gibt kein Projekt. adx lehnt mit einem Problem `MISSING_VALUE` am fehlenden Feld ab, und der Schritt in dessen `next` listet die Werte:

```console
$ tracker ticket create --label | jq -c '.issues[] | {code, path, command: .next[0].command}'
{"code":"MISSING_VALUE","path":"project","command":"tracker ticket create --project"}
$ tracker ticket create --project checkout-web --label | jq -c '[.result.values[].value]'
["bug","checkout","design","payments"]
```

**Ein Ticket erstellen.** Der Probelauf prüft die Labels gegen den Server und sendet nichts. Der echte Lauf antwortet mit denselben Feldern und fügt das Ticket hinzu:

```console
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug --dry-run | jq -c '.code, .result'
"PLANNED"
{"project":"checkout-web","title":"Totals round twice","labels":["bug"]}
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug | jq -c '.result | keys'
["labels","project","ticket","title"]
```

Der Schritt des Probelaufs ist derselbe Aufruf ohne `--dry-run`, mit dem Titel in Anführungszeichen. Der Schritt des echten Laufs ist `tracker ticket show --project checkout-web --id CW-132`.

**Ein überlasteter Server.** Du hast keinen Status zugeordnet. adx versucht ein Lesen bis zu 3-mal erneut, mit wachsender Pause, bei einem Netzwerkfehler, einem 429 oder einem 503. Bleibt der Server überlastet:

```console
$ tracker ticket list --project checkout-web | jq -c '{action, state, code: .issues[0].code}'
{"action":"retry","state":"Nothing was changed.","code":"SERVER_BUSY"}
```

**Ein Senden versucht adx nie erneut.** Die Verbindung bricht ab, nachdem `ticket create` seine Anfrage gesendet hat. adx kann nicht wissen, ob das Ticket existiert, sagt das und nennt den `verify`-Schritt:

```console
$ tracker ticket create --project checkout-web --title 'Totals round twice' | jq -r '.action, .state'
retry
Sent without a response, may have taken effect: the new ticket.
$ tracker ticket create --project checkout-web --title 'Totals round twice' | jq -r '.issues[0].next[0].command'
tracker ticket list --project checkout-web
```

Mit dem Label, das du `act.send` gegeben hast, "the new ticket", benennt `state` die Anfrage. Sendet ein Befehl mehrere Anfragen, wird jede als beantwortet, abgelehnt oder ohne Serverantwort gesendet gelistet.

**Ein Server, der etwas anderes antwortet.** Lässt der Server ein Feld weg oder sendet er `"state": "archived"`, erfüllt die Serverantwort das Schema `Ticket` nicht. adx lehnt mit `SERVER_REFUSED` ab, Aktion `ask`, mit den Problemen des Schemas in der Meldung. Dein Code sieht den falschen Wert nie.

**Kein Token.** Ohne `TRACKER_TOKEN` wird jeder Aufruf, der den Server erreicht, mit `ENV_MISSING` abgelehnt, Aktion `ask`.

**Was eine Meldung nennt.** Das erste Argument von `remote()` ist sein Schlüssel: `schema` listet ihn, und eine Meldung an dich, den Autor, nennt ihn auch, etwa für einen Remote, den in einem Test kein Mock beantwortet. `label` ist Pflicht und nennt den Remote in einer Meldung an den Aufrufer: "GET /tickets/CW-112 of the tracker: the server responded 503 after 1.4 seconds".

**Grenzen.** Jeder Remote nimmt `timeout`, die längste Dauer eines Versuchs einer Anfrage mit seiner Serverantwort, in Millisekunden, und `bytes`, die größte Serverantwort, die adx liest, gezählt, wie sie aus dem Netz kommt, und entpackt. Jede ist eine ganze Zahl bis zu adx' eigenem Wert, 30.000 Millisekunden und 16 MiB, der gilt, wenn du sie weglässt. Aus dem Netz liest adx höchstens `bytes` und die 16 KiB, die ein Kopf einnehmen darf, den Kopf, eine 1xx-Antwort, die Chunk-Rahmung und die Trailer eingeschlossen, wie auch immer der Server die Serverantwort rahmt. Du kannst eine Grenze nur senken: eine höhere, oder eine, die keine ganze Zahl ab 1 ist, ist beim Start ein `DECLARATION`-Fehler.

**Was eine Anfrage sendet und liest.** Jede Anfrage jedes Remotes sendet `user-agent: <name>/<version>` deines Tools, etwa `user-agent: tracker/1.2.0`, denn viele Server lehnen eine Anfrage ohne ab. adx liest eine Serverantwort ohne Kodierung, mit `identity`, gzip, deflate oder br, den Namen in jeder Schreibweise. Jede andere Kodierung, auch eine Liste mehrerer, ist `SERVER_REFUSED`, bevor adx den Body liest: Die Bytes wären nicht die Serverantwort.

**Das offene Web lesen.** Manche Tools lesen eine Seite, die die Person nennt, etwa eine Stellenanzeige an beliebiger URL. Ein Remote mit `public: true` an Stelle von `url` steht für das offene Web. `notes clip` speichert eine solche Seite als Notiz und lädt sie über einen:

```ts
const web = remote('web', {
  label: 'the web',
  public: true,
  redirects: 3,
  timeout: 20_000,
  bytes: LIMIT,
});
```

```ts
plan: {
  output: Written,
  run: async ({ url, file }, { files }) =>
    files.write(file, await web.get(url, 'text', { at: 'url' })),
},
```

- `get` nimmt die ganze URL, die ein Feld des Aufrufs nannte, und `'bytes'` oder `'text'`. Der Text muss UTF-8 sein, sonst wird das Lesen mit `SERVER_REFUSED` abgelehnt.
- `at` ist das Feld, das die URL nannte. Jede Ablehnung des Lesens steht dort, so weiß der Agent, welchen Wert er ändern muss. Es muss ein oberstes Feld des laufenden Befehls sein, wie bei einer Datei; adx prüft es einmal beim Aufruf, bevor etwas gelesen wird, und jeder andere Name ist ein `DECLARATION`-Fehler. Ihre Meldung nennt diese URL; eine URL, zu der eine Weiterleitung führte, ist Text des Servers und folgt darum in Anführungszeichen: "GET https://jobs.example.com/1 of the web: the server responded 404 after 0.4 seconds, led on to 'https://jobs.example.com/2'".
- adx liest nur `https` auf Port 443, ohne Benutzer und an einer öffentlichen Adresse. Es prüft die URL bei jeder Weiterleitung neu und folgt höchstens `redirects` davon, bis zu adx' eigenen fünf. Jede andere URL ist `URL_NOT_ALLOWED`; eine Weiterleitung zu viel ist `SERVER_REFUSED`. Ein Hostname wird dort aufgelöst, wo die Anfrage sich verbindet, also wird ein Name, der zum Rechner selbst oder in ein privates Netz führt, abgelehnt, bevor etwas gesendet wird.
- `timeout` gilt für einen Versuch mit allen seinen Weiterleitungen, und einer Weiterleitung nach Ablauf des Zeitlimits folgt adx nicht mehr. Ein beschäftigter Server wird erneut versucht, wie bei jedem Lesen.
- Ein öffentlicher Remote hat nur `get`. Er nimmt kein `auth`, und `post`, `put`, `patch` und `delete` kompilieren auf ihm nicht: ein Aufruf kann nicht an eine URL senden, die ein Agent gewählt hat. Auf `Remote` allein, dem Typ, als den ein Tool seine Remotes aufzählt, kompiliert nichts, also gilt keine Form als die andere.

**Eine Liste, die zwei Felder braucht.** Die Meilensteine von `tracker` gehören zu einem Team eines Projekts. Ihre Quelle steht in `tickets/schedule.ts`. Sie braucht immer beide Felder, also nennt sie sie einmal, in `requires`. adx antwortet ein Problem für jedes davon, das fehlt, und ruft die Quelle nur mit beiden auf:

```ts
const milestones = requires(['project', 'team'], async ({ project, team }) => {
  const path = ['projects', project, 'teams', team, 'milestones'];
  return (await api.get(path, Named)).map(m => ({ value: m.name }));
});
```

`ticket schedule` legt ein Ticket in einen Meilenstein. Seine Eingabe hat die Felder `id`, `team` und `milestone`. `keyOf(tickets)` sagt, dass `id` einen Schlüssel der Liste nimmt. Anders als `detailOf` macht es diesen Befehl nicht zu dem, der einen Eintrag zeigt. `team` hat auch eine Quelle mit Namen, `teams`:

```ts
values: { id: keyOf(tickets), team: teams, milestone: milestones },
```

Er sendet wie `ticket create`. Sein `verify` ist eine Funktion der Eingabe und kann darum den Eintrag nennen: Nach einem Verbindungsabbruch ist der Schritt `tracker ticket show` mit dem Schlüssel des Aufrufs.

```ts
verify: ({ id }) => show.step({ id }),
```

adx antwortet mit allen fehlenden Feldern auf einmal, ein Problem pro Feld. Der Agent spart einen Aufruf pro Feld:

```console
$ tracker ticket schedule --milestone | jq -c '.issues[] | {path, command: .next[0].command}'
{"path":"project","command":"tracker ticket schedule --project"}
{"path":"team","command":null}
$ tracker ticket schedule --milestone | jq -r '.issues[1].hint'
Give --project first: the values of --team depend on it
```

adx fragt die Quelle jedes fehlenden Feldes, was diese Quelle ihrerseits braucht. Die Teams brauchen das Projekt, und das fehlt auch. Darum hat der Schritt des zweiten Problems kein `command`: adx nennt einen Befehl nur, wenn er so läuft, wie er dasteht. Ist das Projekt gegeben, nennt das Problem für `team` den Befehl `tracker ticket schedule --project checkout-web --team`.

`requires(fields, source)` ist für eine Quelle, die immer dieselben Felder braucht; eine Quelle, deren Bedarf von einem Wert abhängt, gibt `requires(...)` dort zurück, wo sie es feststellt. In `requires(fields, source)` liest die Quelle ihre Felder als Text; ein Feld, das kein Text ist, nennt seinen Typ einmal, wie in `requires<'kind', Kind>(['kind'], source)`. Nenne nur, was sicher fehlt. Ob ein zweites Feld nötig ist, kann vom Wert des ersten abhängen: Hätten nur manche Projekte Teams, gäbe die Quelle zuerst `requires('project')` zurück. `requires` nimmt Felder, die die Quelle liest: `requires('tema')` kompiliert nicht, und der Compiler meldet es an der Quelle. Aus einem Tool ohne Typen antwortet ein Name, der kein Feld des Befehls ist, einen `DECLARATION`-Bug, in beiden Formen.

**Ein Befehl ohne das Projekt.** `global` gilt für jeden Befehl, und ein Befehl kann abweichen. `whoami`, in `user/whoami.ts`, nimmt kein globales Feld. Er hat gar keine Eingabe. Seine Ablehnung betrifft also kein Feld und nutzt `.issue(message)`:

```ts
const inactive = code('USER_INACTIVE', 'ask', 'Ask an admin to activate the account');
```

```ts
const User = z.object({ login: z.string(), active: z.boolean() });

export const whoami = read({
  description: 'names the signed-in user',
  global: false,
  output: User,
  run: async (_, { refuse }) => {
    const user = await api.get(['user'], User);
    return user.active ? user : refuse(inactive.issue(`${user.login} is deactivated`));
  },
});
```

```console
$ tracker whoami | jq -c '.result'
{"login":"ada","active":true}
$ tracker whoami --project checkout-web | jq -r '.issues[0].code'
UNKNOWN_OPTION
```

`project` in diesem `run` zu lesen, kompiliert nicht. Ein solcher Befehl darf ein eigenes Feld namens `project` haben: Sein Schritt und `invoke` nehmen dieses Feld, und adx trägt seinen Wert nur über `.carry`, das ihn an diesem Feld prüft, in ein globales Feld. Ein Befehl kann ein globales Feld auch optional machen, wie `stats`, das die Tickets eines Projekts oder aller zählt. `run` sieht dann `string | undefined`:

```ts
global: { project: 'optional' },
```

`tracker schema <command>` zeigt, ob ein Befehl die Option nimmt, und adx trägt den Wert nur aus einem Aufruf eines Befehls, der sie nimmt, in Schritte zu Befehlen, die sie nehmen.

**Ein Schritt über Verzeichnisse hinweg.** Ein guter Schritt nach `whoami` ist die Liste der Tickets. Aber `whoami` liegt in `user/`, die Liste liegt in `tickets/`, und nach der Regel dieses Aufbaus importiert ein Feature kein anderes. Darum steht der Schritt dort, wo die Features zusammenkommen: am Tool, mit `after`.

```ts
next: [after(whoami, () => [tickets.step()])],
```

```console
$ tracker whoami | jq -c '.next[0]'
{"description":"lists the tickets of a project","command":"tracker ticket list","requires":["project"]}
```

- Ein `next`, dessen Schritte im eigenen Verzeichnis des Befehls bleiben, steht am Befehl, wie in `ticket create`. Ein `next` zu einem Befehl eines anderen Verzeichnisses steht am Tool.
- `after` nimmt einen Befehl und eine Funktion wie `next`. Die Funktion bekommt das Ergebnis des echten Laufs und die Eingabe, beide vom Befehl typisiert.
- `after` nimmt statt eines Befehls auch eine Liste von Befehlen: `after([create, close], next)` gibt beiden dieselben Schritte. Die Funktion muss zu jedem Befehl der Liste passen, also liest sie nur, was alle antworten und nehmen. Eine leere Liste kompiliert nicht.
- Seine Schritte folgen den Schritten des eigenen `next` des Befehls.
- Ein `after` für einen Befehl, den das Tool nicht listet, ist ein `DECLARATION`-Fehler beim Start.
- Ein `after` tut nichts, bis das Tool es in `next` listet. adx lehnt ein Tool ab, das ein `after` anlegt und es nicht listet: Jeder Aufruf antwortet mit einem `DECLARATION`-Fehler.
- In einem größeren Tool bekommt die Liste von `next` eine eigene Datei in `cli/`.

**Ein Schritt über Verzeichnisse hinweg nach einem Code.** Die Schritte eines Problems, in seinem `next`, haben dieselbe Grenze. `.next(step)` steht im Handler, also nennt es einen Befehl aus dem eigenen Verzeichnis des Handlers. `tracker` braucht nicht mehr. Ein größeres Tool schon. Angenommen, ein Tool, das Apps ausliefert, lehnt eine eingefrorene Umgebung mit einem Code ab, `ENV_FROZEN`, aus zwei Features. Der Code liegt in `core/`, und der Befehl, der hilft, die Liste der Umgebungen, liegt im Feature `env/`. Weder `core/` noch das andere Feature darf ihn importieren. Darum steht der Schritt am Tool, mit `after`, das statt eines Befehls den Code nimmt, in derselben Liste `next`:

```ts
// core/ to env/: the list of environments shows which are frozen
after(frozen, () => [envs.step()]),
```

- `after` gibt die Schritte über Verzeichnisse hinweg, nach einem Befehl wie nach einem Code, und alle stehen in `next` des Tools. Das eigene `.next(step)` eines Problems nennt einen Schritt innerhalb seines Verzeichnisses.
- `after` nimmt einen Code oder eine Liste von Codes und eine Funktion, die mit den Schritten antwortet. adx hängt sie an jedes Problem mit dem Code, hinter die Schritte, die das Problem selbst nennt.
- Mehrere `after` für einen Code folgen in der Reihenfolge von `next`, wie bei einem Befehl. Eine Liste mischt keinen Code mit einem Befehl: `after([frozen, set], next)` kompiliert nicht.
- Ein Problem, das keinen Schritt nennt und kein `after` für seinen Code hat, bekommt den Befehl, den adx ableitet, etwa aus der Quelle des Feldes.
- Die Funktion bekommt nichts, also ruft adx sie beim Start auf. Ein Schritt zu einem Befehl, den das Tool nicht listet, oder zu einem Namen, den `schema` nicht kennt, ist ein `DECLARATION`-Fehler, und ein Schritt aus `step()` auch: Die Probleme des Codes brauchen einen Befehl.

Der Befehl, der hilft, muss oft wissen, woran der abgelehnte Aufruf gearbeitet hat. `hello friends greet` grüßt einen Freund als Kollegen oder als Verwandten und lehnt einen Freund der anderen Art mit `WRONG_KIND` ab. Der Befehl, der hilft, listet die Freunde der Art, die dieser Aufruf genannt hat. Der Schritt nimmt die Art aus dem abgelehnten Aufruf, mit `.carry`, und nennt `--name` ohne Wert, mit `.lists`:

```ts
after(wrongKind, () => [show.step().carry('kind').lists('name')]),
```

- `.carry` nimmt Felder des Zielbefehls: `.carry('kinds')` kompiliert nicht.
- adx nimmt den Wert des gleichnamigen Feldes aus dem abgelehnten Aufruf nur, wenn der Zielbefehl ihn in einem echten Aufruf annehmen würde. Kann adx das nicht prüfen, bleibt der Wert weg.
- Der Wert muss das Schema des Zielbefehls erfüllen. Ein Aufruf mit `--kind colleague` antwortet mit `hello friends show --kind colleague --name`.
- Hat das Feld im Zielbefehl eine Quelle, muss der Wert auch in ihrer Liste stehen.
- Ist diese Quelle `existing`, bleibt ein Name weg, der schon vorhanden ist, denn der Zielbefehl würde ihn ohne `--replace` ablehnen. Ein freier Name wird übernommen.
- adx prüft die Werte, die es mitträgt, zusammen, als einen Aufruf des Zielbefehls, in der Reihenfolge seiner Felder. Ein Wert, der auf ein anderes Feld wartet, wird geprüft, sobald dieses Feld genommen ist, neben jedem bis dahin genommenen Wert. Ein Wert, der einen anderen aus dessen Liste schiebt, bleibt weg, und ebenso einer, mit dem die Quelle des Feldes, das der Schritt listet, einen Aufruf ablehnt, den sie ohne den Wert annimmt. Eine Auflistung, die auch ohne den Wert ablehnt, etwa eine, deren Quelle einen Remote liest, hält keinen Wert fern.
- Eine Quelle, die `requires(...)` antwortet, kann ihre Werte noch nicht listen, also bleibt der Wert weg, außer ein danach genommener Wert gibt das Feld, das sie braucht.
- adx sperrt jeden Remote, während es eine Ablehnung beantwortet. Eine Quelle, die einen aufruft, sendet keine Anfrage, und der Wert bleibt weg. So sendet eine Ablehnung nie eine Anfrage.
- Sonst bleibt das Feld aus dem Befehl weg.
- `.lists` nennt die Option eines Feldes ohne Wert, also listet der Aufruf die Werte, die das Feld nimmt. Es kompiliert nur für ein Feld, das in `values` des Zielbefehls eine Quelle hat, wie `name` in `friends show`.
- Ein Feld, das der Schritt listet, steht nicht in seinem `requires`: Der Schritt listet die Werte, und der Agent wählt einen. Ein Schritt, der dem Feld einen Wert gibt, kann es nicht auch listen, also kompiliert `show.step({ name: 'ada' }).lists('name')` nicht. Ebenso wenig ein Schritt, der ein Feld in `.requires` und in `.lists` nennt, in beiden Reihenfolgen.
- Ein globales Feld lässt sich nicht mit `.lists` listen: Seine Quelle steht in `global`, nicht in `values` des Befehls.

### Ein Checker für eine Codebasis

`lintkit` prüft die Go-Dateien eines Verzeichnisses gegen Hausregeln. Es liest nur, und seine Antwort wächst mit dem Code: 47 Funde in einem Paket sind normal. Zwei neue Teile:

- **Ein Root aus einem Marker**: `marker('go.mod')` ist das nächste Verzeichnis am oder über dem Arbeitsverzeichnis, das eine `go.mod` enthält. Er folgt dem Arbeitsverzeichnis, also hat er keine Variable und keine Option.
- **Pfad-Schemas**: `dir(root, { label })` ist ein Zod-Schema für ein Verzeichnis in einem Root. Der Aufrufer schreibt einen Pfad, und `run` bekommt ein `Dir`. `label` ist das Wort für das Verzeichnis in einer Meldung, wie bei `inFile`. `walk` nennt jeden Eintrag darunter, dessen Name auf das Suffix endet, in sortierter Reihenfolge: Es betritt jedes Verzeichnis und nennt alles andere, auch einen Link oder eine Spezialdatei, und betritt keinen Link. Das Lesen eines Eintrags, der keine reguläre Datei ist, wird mit `NOT_A_FILE` am Feld des Verzeichnisses abgelehnt, und seine Meldung nennt den Eintrag bei seinem Pfad; ein Fehler des Systems an einem Verzeichnis darunter steht ebenfalls dort; `text` hört an der Grenze auf, die du angibst.

```ts
const gomod = root('module', marker('go.mod'), { description: 'holds the Go module to check' });
```

`Finding` ist das Zod-Schema eines Funds. Seine Felder sind `id`, `rule`, `file`, `line`, `message` und `source`, die Zeilen um den Fund. Eine Funktion liest die Dateien und sammelt die Funde:

```ts
const SOURCE_BYTES = 1_048_576; // no Go file of ours is larger than 1 MiB

async function findAll(directory: Dir, only: readonly string[]) {
  const all: z.output<typeof Finding>[] = [];
  for await (const file of directory.walk('.go')) {
    const text = await file.text(SOURCE_BYTES);
    all.push(...lint(file.path, text, only));
  }
  return all;
}
```

`lint` und `RULES` kommen aus `rules.ts`, deinem eigenen Modul. `RULES` ist die Liste der Regelnamen, `as const`, und `lint` baut jeden Fund, mit einer id, die aus Regel, Datei und Zeile gehasht ist. Eine zu große Datei oder ein Eintrag, der keine reguläre Datei ist, etwa ein Link, lässt `file.text` die eigene Ablehnung von adx werfen, die die Datei schon nennt. Ein `--dir`, das das Modul verlässt oder kein Verzeichnis ist, das nur über Verzeichnisse erreicht wird, wird vor `run` abgelehnt. Du fängst keins von beiden.

Die Liste, mit einer Regel über zwei Felder in `run` und einem eigenen Schritt in `next`:

```ts
const noRule = code('NO_RULE', 'fix', 'Name a rule, or leave --strict out');
const noFinding = code('FINDING_NOT_FOUND', 'fix', 'Run the check again and use an id it lists');
```

```ts
const findings = list({
  description: 'checks the Go files of a directory',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }).describe('the directory to check'),
    rule: z.array(z.enum(RULES)).default([]).describe('a rule; may repeat'),
    strict: z.boolean().default(false).describe('refuse a check of all rules'),
  }),
  example: { dir: '.' },
  item: Finding,
  key: 'id',
  fields: ['rule', 'file', 'line'],
  run: async ({ dir, rule, strict }, { page, refuse }) => {
    if (strict && rule.length === 0)
      return refuse(noRule.at('rule', 'A strict check names no rule'));
    return paged(await findAll(dir, rule), page);
  },
  next: result => (result.items.length > 0 ? [step('fix the findings, then check again')] : []),
});
```

Die eigenen Schritte einer Liste kommen nach denen, die adx ableitet: der folgenden Seite und dem Detailbefehl. Ohne Fund folgt nichts, also nennt die Liste keinen eigenen Schritt.

Der Befehl `finding` zeigt einen Fund ganz, wie `language` in `hello`. Seine `id` nimmt einen Schlüssel der Prüfung:

```ts
values: { id: detailOf(findings) },
```

Das Tool listet beide. Die Konstante der Liste heißt `findings`, und ihr Wort ist `check`:

```ts
export const lintkit = tool({
  name: 'lintkit',
  version: '0.4.0',
  description: 'checks Go files against house rules',
  roots: [gomod],
  commands: { check: findings, finding },
});
```

**Ein Paket prüfen.** Die Kurzform hält 47 Funde bei je wenigen Feldern:

```console
$ cd ~/src/shop
$ lintkit check --dir ./internal/billing | jq -c '.result.items[0], .result.total'
{"id":"f-7c2e91","rule":"error-wrap","file":"internal/billing/invoice.go","line":41}
47
$ lintkit check --dir ./internal/billing | jq -r '.next[] | .command // .description'
lintkit finding --dir internal/billing
fix the findings, then check again
```

Alle 47 passen auf die Standardseite von 50, also gibt es keinen Schritt zu einer folgenden Seite. Der Schritt zum Detailbefehl braucht noch die id, und er trägt `--dir`, weil `finding` ein Feld mit demselben Namen hat. Das Verzeichnis kommt als `internal/billing` zurück: adx bereinigt jeden Pfad und zeigt ihn relativ zum Root. `./internal/billing` und `internal/billing` sind also überall derselbe Wert.

**Ein Fund ganz**, mit seinen Quellzeilen:

```console
$ lintkit finding --dir internal/billing --id f-7c2e91 | jq -r '.result.source'
39	if err != nil {
40		log.Print(err)
41		return fmt.Errorf("charge failed: %v", err)
```

**Pfade außerhalb des Moduls** werden abgelehnt, bevor dein Code läuft:

```console
$ lintkit check --dir ../secrets/key.go | jq -c '.issues[0] | {code, path}'
{"code":"PATH_OUTSIDE","path":"dir"}
```

Aus einem Verzeichnis ohne `go.mod` darüber wird jeder Aufruf mit `ROOT_NOT_FOUND` abgelehnt, Aktion `ask`.

### Dateien, die der Aufruf nennt

`notes` hält Markdown-Notizen in einem Verzeichnis. Sein Root hat einen eigenen Ort, `~/notes`. Hier nennt der Aufrufer die Datei. Darum kommen zwei weitere Pfad-Schemas dazu: `outFile(root, { label })` für eine Datei zum Schreiben und `inFile(root, { label })` für eine Datei zum Lesen, die existieren muss. `label` ist das Wort für die Datei in einer Meldung, wie bei `home.file`; das Feld kennt adx, darum fragt es nicht nach `at`. Ein Pfadfeld ohne `label` kompiliert nicht und ist beim Start ein `DECLARATION`-Fehler.

```ts
const home = root('home', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });
```

```ts
const NoteIn = z.object({
  file: outFile(home, { label: 'note' }).describe('where the note goes, such as ideas/q3.md'),
  title: z.string().describe("the note's title"),
  text: multiline().describe('the note itself, Markdown'),
});
const example = {
  file: 'ideas/q3.md',
  title: 'Q3 roadmap',
  text: '- ship saved carts',
};
```

```ts
const add = effect({
  description: 'stores one note',
  input: NoteIn,
  example,
  plan: {
    output: Written,
    run: (note, { files }) => files.write(note.file, render(note)),
  },
});
```

`render` ist deine eigene Funktion: Sie antwortet mit dem Markdown-Text einer Notiz. Bevor dein Plan läuft, prüft adx das Ziel: Der Pfad bleibt im Root, und kein Verzeichnis steht dort, wo die Datei hinkommt. Fehlende Elternverzeichnisse werden mit der Datei angelegt.

Ein zweites `notes add` auf dieselbe Datei wird mit `ALREADY_EXISTS` abgelehnt, wie in `hello`. Das Problem steht an dem Feld, das die Datei genannt hat. Sein `path` ist also `file`, und seine Meldung nennt das Label: "The note ideas/q3.md exists and holds other bytes". Ein Lesen der Datei im Handler steht ebenfalls dort. Ein Pfad, der das Verzeichnis verlässt, etwa `--file ../.ssh/config`, wird mit `PATH_OUTSIDE` abgelehnt. Ein absoluter Pfad wird genommen, wenn er in das Verzeichnis führt, etwa `--file ~/notes/ideas/q3.md`, und adx nennt ihn relativ zum Verzeichnis, `ideas/q3.md`, wie jeden anderen Pfad: im `path` der Datei, in jeder Meldung und in der Antwort. Dem Weg in das Verzeichnis wird Link für Link gefolgt, höchstens 32 Links, wie macOS folgt (`SYMLOOP_MAX` von POSIX), also liegt auch ein Link, der hinausführt, außerhalb; sobald der Weg im Verzeichnis ist, wird keinem Link mehr gefolgt, wie bei einem relativen Pfad. Ein Schreiben folgt keinem Link an seinem Ende, wo der Link auch steht: Ein Pfad, dessen letzter Teil ein Link außerhalb des Verzeichnisses ist, würde an diesem Link schreiben, also ist er `PATH_OUTSIDE`, auch mit `--replace`. Ein Link, der schon am Ziel steht, zählt als Datei, die es gibt, wohin er auch führt: `ALREADY_EXISTS` ohne `--replace`, und mit `--replace` ersetzt der Schreibvorgang den Link selbst. adx schreibt nie durch einen Link hindurch.

`notes append` ist dazu da, eine Datei zu ändern, also nutzt es `files.update`:

```ts
const append = effect({
  description: 'adds text to the end of a note',
  input: z.object({
    file: inFile(home, { label: 'note' }).describe('the note to add to'),
    text: multiline().describe('the text to add, Markdown'),
  }),
  example: { file: 'ideas/q3.md', text: '- ship gift cards' },
  replace: false,
  plan: {
    output: Written,
    run: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
  },
});
```

```console
$ notes append --file ideas/q3.md --text='- ship gift cards' --dry-run | jq -c '.result.changes.added'
["- ship gift cards"]
```

`outFile`, `inFile` und `home.file(...)` antworten mit einem Typ, `File`. So lässt sich jeder Datei-Handle mit einer Grenze lesen und vormerken.

**Eine Datei, die die Person irgendwo nennt.** `notes take` speichert eine Markdown-Datei, die die Person nennt, wo sie auch unter dem Home-Verzeichnis liegt. Ein zweiter Root hält solche Dateien, und `readOnly: true` sagt, dass notes sie nur liest. Ein dritter, `here`, ist das Arbeitsverzeichnis, so nimmt ein Feld einen Pfad von dort, wie die Shell ihn liest:

```ts
const here = root('here', cwd, {
  description: 'holds the files the person names from the working directory',
  readOnly: true,
});
const named = root('files', envDir('NOTES_FILES', '~'), {
  description: 'holds the files the person names, which notes only reads',
  readOnly: true,
});
```

```ts
const take = effect({
  description: 'stores a Markdown file or a page the person names as a note',
  input: z.object({
    from: inFile([here, named], { label: 'file', remote: web }).describe(
      'the file to take, such as ~/Downloads/q3.md, or a page, such as https://jobs.example.com/1',
    ),
    file: outFile(home, { label: 'note' }).describe('where the note goes'),
  }),
  example: { from: 'Downloads/q3.md', file: 'ideas/q3.md' },
  plan: {
    output: Written,
    run: async ({ from, file }, { files }) => files.write(file, await from.text(LIMIT)),
  },
});
```

Ein relativer Pfad zählt ab dem ersten Root, `here`: `notes take --from q3.md` in `~/Downloads` nimmt diese Datei, und der Handler bekommt sie als `q3.md`, relativ zu `here`. Die Shell macht aus `~/Downloads/q3.md` einen absoluten Pfad, der zum ersten Root gehört, in den sein Weg führt: `here` in `~/Downloads`, `files` überall sonst, wo der Handler ihn als `Downloads/q3.md` bekommt. Ein `..`, das aus dem Arbeitsverzeichnis führt, ist `PATH_OUTSIDE`, außer es führt in `files`. Ein Pfad in keinem der Roots, etwa `/etc/hosts`, ist `PATH_OUTSIDE`, benannt, wie er getippt wurde; die Person verschiebt `files` mit `--files` oder `NOTES_FILES`. Ein Schritt nennt eine solche Datei ab `/`, so gilt er in jedem Verzeichnis. Im Test-Kit ist `here` das Arbeitsverzeichnis, das das Kit anlegt, also landet ein Seed von `here` dort, und das Beispiel besteht `conformance` und `adxcheck`:

```console
$ notes take --from ~/Downloads/q3.md --file ideas/q3.md | jq -c '.result | {file, replaces}'
{"file":"ideas/q3.md","replaces":false}
$ notes take --from /etc/hosts --file ideas/hosts.md | jq -c '.issues[0] | {code, path}'
{"code":"PATH_OUTSIDE","path":"from"}
```

adx merkt in einen Root, der nur liest, auf keinem Weg ein Schreiben vor: Ein `files.write` oder `files.update` einer seiner Dateien ist ein `DECLARATION`-Fehler des Tools, und ein `outFile` von ihm ist ein `DECLARATION`-Fehler beim Start. Ein Pfad, den der Aufrufer gewählt hat und den das System verweigert, wegen eines fehlenden Rechts, eines fehlenden Verzeichnisses oder eines Orts, der nur gelesen werden kann, ist `PATH_REFUSED`, Aktion `fix`: Ein anderer Pfad kann helfen. Seine Meldung nennt den Pfad relativ zu seinem Root, etwa "open of Downloads/q3.md failed with EACCES".

**Eine Datei oder eine Adresse.** `remote: web` lässt `from` auch eine Seite nehmen, über den öffentlichen Remote `web` aus [Das offene Web lesen](#eine-remote-api-einbinden). Ein Wert, der mit einem URL-Schema (scheme) und `//` beginnt, etwa `https://`, ist eine Adresse; jeder andere Wert ist eine Datei unter den Roots, wie ohne `remote`, auch ein Name mit einem Doppelpunkt wie `a:b.md`. Der Handler bekommt ein `File` oder ein `RemoteFile` und liest beide gleich, mit `text(limit)` und `bytes(limit)`. Ein `RemoteFile` hat `url`, die URL, wie adx sie liest, ohne ihr Fragment, und `typed`, wie der Aufrufer sie getippt hat, und kein `path` und kein `exists`: Ob an einer URL etwas steht, kostet eine Anfrage. `'path' in from` erkennt ein `File`.

Bevor der Handler läuft, prüft adx jede Adresse an ihrem Text, neben den Pfaden der Dateien: Eine verweigerte Datei und eine verweigerte Adresse eines Aufrufs stehen in einer Antwort, jede an ihrer Stelle, etwa `notes.1` für den zweiten Wert einer Liste. Ein Lesen sendet über `web`, mit seinen Grenzen und Weiterleitungen, jede Verweigerung an derselben Stelle, und jedes Lesen sendet erneut. Eine Antwort über der Grenze des Lesens ist `INPUT_TOO_LARGE`, wie bei einer Datei; über `bytes` des Remotes `SERVER_REFUSED`. Nur ein öffentlicher Remote kompiliert als `remote`, auch in einem Objekt in einer Variablen; einer, der nicht öffentlich ist, dort übergeben, wo die Typen nicht hinsehen, oder einer, den das Tool nicht auflistet, ist beim Start ein `DECLARATION`-Fehler. Ein Schritt nennt eine Adresse, wie der Aufrufer sie getippt hat. Nur die Eingabe des Aufrufs setzt eine entfernte Datei an ihr Feld: Eine, die dein Handler selbst parst, wird nicht gelesen, ein `DECLARATION`-Fehler. Keine Meldung wiederholt einen Benutzer oder ein Passwort einer URL.

```console
$ notes take --from http://jobs.example.com/1 --file jobs/1.md | jq -c '.issues[0] | {code, path}'
{"code":"URL_NOT_ALLOWED","path":"from"}
```

**Ein Verzeichnis, das das Tool mitbringt.** Ein Root kann an einem festen absoluten Pfad liegen, etwa die Vorlagen, die ein Paket neben seinem Code mitbringt. Eine Datei-URL nennt ihn von der Datei aus, die den Root deklariert, ohne Import von Node, und adx macht aus der URL den Pfad:

```ts
const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the templates the tool ships',
  readOnly: true,
});
```

Ein solcher Root liest nur: Ohne `readOnly: true` kompiliert er nicht. Ein absoluter Pfad als Text geht auch; ein Pfad, der nicht absolut ist, oder eine URL, die keinen Pfad nennt, etwa eine `https`-URL, ist beim Start ein `DECLARATION`-Fehler. Kein Aufruf verschiebt ihn, also nimmt er keine Option, und `schema` zeigt seine `description` und keinen Ort, da sein Verzeichnis dort liegt, wo das Tool installiert ist. Ein Verzeichnis, das es nicht gibt, ist bei seiner ersten Nutzung `ROOT_NOT_FOUND` am Root. Seine Dateien gehören dem Tool, also ist eine Ablehnung einer Datei, die das Tool nennt, über `assets.file` oder `assets.list`, und des Verzeichnisses selbst von der Aktion `bug`: Die Installation ist kaputt, und kein Aufruf kann sie reparieren. Ein fehlendes Verzeichnis dort wird abgelehnt, nie eine leere Liste. Ein Pfadfeld über einem solchen Root behält seine Aktionen, da der Aufrufer den Pfad getippt hat. Das Testkit liest das echte Verzeichnis; ein Seed dafür wird mit `INVALID_INPUT` abgelehnt, da das Testkit in kein echtes Verzeichnis schreibt.

**Mehrere Dateien.** Jede Datei, die in einem `plan` vorgemerkt ist, wird mit den anderen geschrieben, alle oder keine. Der Befehl `add-indexed` speichert die Notiz und führt einen Index, eine eigene Datei des Tools. Kein Feld nennt den Index, darum lässt er `at` weg, `{ label: 'index' }`, und steht an seinem Root: Eine Ablehnung steht an `home`, wie ein Problem an einem Root, mit dem Verzeichnis am Ende ihrer Meldung. Die erste Notiz legt den Index an, und die späteren aktualisieren ihn, weil `update` nie eine Datei anlegt. `indexWith` ist deine eigene Funktion: Sie antwortet mit dem Indextext samt der Zeile der Notiz.

```ts
plan: {
  output: z.object({ note: Written, index: Written }),
  run: async (note, { files }) => {
    const index = home.file('index.md', { label: 'index' });
    return {
      note: files.write(note.file, render(note)),
      index: index.exists
        ? await files.update(index, LIMIT, old => indexWith(old, note))
        : files.write(index, indexWith('', note)),
    };
  },
},
```

Die Tabelle von `notes` listet beide Befehle. `add` ist ein Befehl, also kann es nicht zugleich eine Gruppe sein: Der zweite Befehl ist ein Wort, `add-indexed`. Ein Schlüssel mit Bindestrich steht in Anführungszeichen:

```ts
commands: { add, 'add-indexed': addIndexed, append, clip, show, take },
```

adx schreibt jede Datei ganz neben ihren Platz und benennt sie dann nacheinander um. Ein Absturz oder eine volle Platte hinterlässt nie eine halbe Notiz. Zwei Umbenennungen sind kein atomarer Schritt. Scheitert eine spätere, nennt `state` die Dateien, die schon verschoben sind:

```console
$ notes add-indexed --file ideas/q4.md --title Q4 --text='- tbd' | jq -r '.state'
Moved in: ideas/q4.md. Not moved: index.md. The temporary file was removed.
```

**Eine volle Platte.** Die Antwort sagt, was übrig ist:

```console
$ notes add --file ideas/q5.md --title Q5 --text='- tbd' | jq -c '.action, .state, .issues[0].code'
"ask"
"Nothing was changed. The temporary file was removed."
"SYSTEM_REFUSED"
```

Die Aktion ist `ask`: Eine volle Platte behebt die Person, der Agent versucht es nicht erneut. Ein fehlendes Recht an der Datei, die der Aufrufer genannt hat, ist `PATH_REFUSED`, Aktion `fix`, wie oben.

### Ein Programm ausführen

Manche Arbeit gehört einem anderen Programm: Ein PDF setzt LibreOffice, nicht dein Tool. Ein Tool, das ein Programm selbst startet, braucht ein temporäres Verzeichnis, ein Zeitlimit, ein Aufräumen und einen Weg, ohne das Programm zu testen. adx übernimmt alle vier. Du deklarierst das Programm einmal, wie du einen Remote deklarierst, und führst es dort aus, wo du seine Datei brauchst.

Das Beispiel ist `docs`, ein Tool mit einem Befehl, der das PDF einer Word-Datei schreibt. Zuerst das Programm, neben einem Root für die Schriften, die das Tool mitliefert:

```ts
export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: LIMIT,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});
```

Jeder Teil ist Pflicht.

- `'soffice'` ist der Schlüssel: `schema` und eine Meldung an dich nennen das Programm so. `label` ist das Wort in einem Satz an den Aufrufer, etwa "LibreOffice ended with exit code 1".
- `paths` sind die Orte, an denen adx nachsieht, der Reihe nach. Jeder ist absolut. Der erste, an dem eine Datei liegt, die das System ausführen kann, ist das Programm. adx sieht nirgends sonst nach, auch nicht in `PATH`. Eine Datei namens `soffice` in einem Verzeichnis, das der Aufrufer bestimmt, läuft also nie.
- `timeout` ist der längste Lauf, in Millisekunden. Danach hält adx das Programm an, mit jedem Kind in seiner Prozessgruppe, und der Lauf endet dann, was immer ein Kind tut. `bytes` ist die größte Datei, die adx zurückliest.
- `codes` hält `missing`, `failed` und `timeout`, drei Codes von dir, mit `code()` gemacht. adx meldet `missing`, wenn das Programm an keinem seiner Pfade liegt, `failed`, wenn es mit einem Fehler endet, keine Datei hinterlässt oder eine größere als `bytes`, und `timeout`, wenn adx es anhält. Du schreibst die Aktion und den Hinweis; adx schreibt die Meldung.

```ts
const notInstalled = code(
  'NOT_INSTALLED',
  'ask',
  'Ask the person to install LibreOffice, then call again',
);
```

Das Tool listet das Programm auf, wie es seine Roots auflistet:

```ts
export const docs = tool({
  name: 'docs',
  version: '0.1.0',
  description: 'converts documents',
  roots: [here, assets],
  programs: [soffice],
  commands: { pdf },
});
```

Der Lauf eines Programms, das das Tool nicht auflistet, ist ein `DECLARATION`-Fehler. `docs schema` zeigt jedes Programm mit seinen Pfaden und seinen Grenzen.

**Der Lauf.** `run` antwortet mit den Bytes einer Datei, die das Programm hinterlassen hat:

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

adx legt ein frisches Verzeichnis an, schreibt `inputs` hinein, startet das Programm dort, liest `target` zurück und entfernt das Verzeichnis. Jeder Teil ist Pflicht: Ein Lauf ohne Dateien schreibt `inputs: {}`, eine geschlossene Umgebung `env: {}`.

- `at` ist das Feld des Aufrufs, zu dem der Lauf gehört. Jede Ablehnung des Laufs steht dort. Es ist ein oberstes Feld des Befehls, sonst `DECLARATION`.
- `inputs` enthält, was das Programm in seinem Verzeichnis findet, nach seinem Ort dort. Bytes werden geschrieben. Ein Verzeichnis wird verlinkt, nicht kopiert: `assets.dir('fonts')` ist ein Verzeichnis eines Roots, `soffice.dir('../Resources/fonts')` ein Verzeichnis neben dem Programm, relativ zu dem Verzeichnis, in dem seine Datei wirklich liegt.
- `target` ist die eine Datei, die adx zurückliest, bis zu `bytes`. Sie muss eine normale Datei im Verzeichnis sein. Ein Link an ihrer Stelle zählt als keine Datei.
- `env` enthält die einzigen Variablen, die das Programm bekommt. Es sieht keine Variable der Person, auch nicht `PATH`: Ein Programm, das eine braucht, bekommt sie hier, als fester Text.
- `args` sind die Argumente. Jedes ist ein Text oder eine Liste von Teilen, die adx zusammenfügt.

**Das Verzeichnis eines Laufs.** Ein Handler bekommt keinen Pfad, wie überall in adx. Die meisten Programme brauchen keinen: Sie laufen im Verzeichnis, und `cv.docx` ist ein relativer Name. LibreOffice ist die Ausnahme: Es nimmt das Verzeichnis seines Profils nur als absolute Adresse. Also schreibt adx das Verzeichnis selbst in das Argument. `runDir('profile')` steht für den Ort `profile` im Verzeichnis des Laufs, `runDir()` für das Verzeichnis. Der Wert enthält nichts, was du lesen kannst: Er ist ein leeres, eingefrorenes Objekt, und adx baut den Pfad erst, wenn es das Programm startet. Der Pfad liest sich gleich als reiner Text, in einer URL und in einem XML-Text, denn adx legt das Verzeichnis nur an einem Pfad aus Buchstaben, Ziffern, `.`, `_`, `~`, `-` und `/` an. `'file://'` davor ist also eine gültige Adresse, und es gibt nichts zu maskieren. Ein Temp-Verzeichnis mit einem anderen Zeichen im Pfad lehnt den Lauf mit `SYSTEM_REFUSED` ab, Aktion `ask`, und nennt `TMPDIR`.

Ein Wert von `env` nimmt dieselben Teile. Gib einen Ort als Teil an, nie als Text: `FONTCONFIG_PATH: [runDir()]`, nicht `FONTCONFIG_PATH: '.'`. adx streicht jeden Text aus `env` aus einer Meldung, wie es ein Token streicht, und ein Text so kurz wie `.` würde jeden Punkt in dem streichen, was das Programm gesagt hat.

Ein Ort ist ein relativer Pfad aus Namen. `target`, jeder Schlüssel von `inputs` und jedes `runDir(...)` bestehen dieselbe Prüfung: kein `.` oder `..`, kein leerer Teil, nicht absolut, kein NUL. Ein Literal, das sie nicht besteht, kompiliert nicht. Ein Text, der zur Laufzeit entsteht, wird dort abgelehnt, wo adx seinen Pfad baut, als `DECLARATION`-Fehler. Kein Schlüssel von `inputs` liegt unter einem anderen, etwa `a` und `a/b`: adx prüft die Schlüssel zusammen, bevor es einen schreibt, also ändert die Reihenfolge nichts.

```ts
// @ts-expect-error a place inside the directory of a run has no way up
runDir('../profile');
```

**Was ein Lauf verlinken darf.** Ein Verzeichnis eines Roots, der nur liest, oder ein Verzeichnis neben dem Programm. Ein Verzeichnis eines Roots, der Schreiben annimmt, kompiliert in `inputs` nicht. So kann ein Lauf die Daten deines Tools nicht an adx vorbei ändern:

```ts
// @ts-expect-error a run links in no directory of a root that takes writes
void soffice.run({ at: 'docx', args: [], inputs: { f: home.dir('x') }, target: 'cv.pdf', env: {} });
```

Das ist kein Schloss. adx kann ein Programm nicht einsperren: Ein Programm kann durch einen Link schreiben und überall sonst, wo der Benutzer schreiben darf. `run` ist für ein Programm, das außerhalb seines Verzeichnisses nichts hinterlässt. Darum startet es auch in einem Probelauf, hier in `plan`, und der Probelauf antwortet mit den Bytes, die der echte Lauf schreibt.

**Wenn ein Lauf scheitert.** adx baut die Meldung aus festen Teilen und zitiert dann, was das Programm geschrieben hat: zuerst sein stderr, die letzten 20 Zeilen, höchstens 2.000 Zeichen. Ein Pfad im Verzeichnis des Laufs steht dort als sein Dateiname.

```console
$ docs pdf --docx cv.docx --out cv.pdf | jq '.action, .issues[0]'
"ask"
{
  "code": "CONVERSION_FAILED",
  "path": "docx",
  "message": "LibreOffice ended with exit code 1 after 0.4 seconds and said 'Error: source file could not be loaded'",
  "hint": "Tell the person what LibreOffice answered"
}
```

| Was passiert ist | Code | Die Meldung |
| --- | --- | --- |
| Das Programm liegt an keinem seiner Pfade | `missing` | `LibreOffice is not installed: no program lies at /Applications/…/soffice, /usr/bin/soffice` |
| Es endete mit einem Fehler | `failed` | `LibreOffice ended with exit code 1 after 0.4 seconds and said '…'` |
| Ein Signal beendete es | `failed` | `LibreOffice was ended by SIGSEGV after 0.4 seconds and said '…'` |
| Es hinterließ keine Datei `target` | `failed` | `LibreOffice ended with exit code 0 after 3.2 seconds and left no file cv.pdf and said nothing` |
| Es hinterließ eine größere Datei als `bytes` | `failed` | `… and left a file cv.pdf of more than 20000000 bytes and said nothing` |
| Das System startete es nicht | `failed` | `LibreOffice did not start: spawn failed with EACCES` |
| Es lief länger als `timeout` | `timeout` | `LibreOffice did not end within 120000 milliseconds and was stopped and said '…'` |

Ein Schritt von adx, den das System verweigert, etwa eine Datei von `inputs` auf einer vollen Platte, ist `SYSTEM_REFUSED` am Feld. Das Programm wird bei jedem Lauf gesucht, nicht beim Start des Tools. Ein Tool, dessen Programm fehlt, führt jeden anderen Befehl trotzdem aus.

**Das Verzeichnis verschwindet auf jedem Weg hinaus.** adx entfernt es nach dem Lauf, nach einem gescheiterten Lauf, nach einem Zeitlimit und nach einem Fehler dazwischen, welche Rechte das Programm den Verzeichnissen darin auch gegeben hat. Solange ein Lauf läuft, hört adx auf eine Unterbrechung (SIGINT, SIGTERM, SIGHUP): Es beendet das Programm und entfernt das Verzeichnis. Der Listener von adx läuft vor jedem Listener deines Tools, auch vor einem, den dein Tool während eines Laufs hinzufügt oder nach vorn stellt. Ein Tool ohne eigenen Listener für dieses Signal bekommt das Signal erneut, sodass es endet wie ohne adx. Ein Tool, das selbst darauf hört, hört es einmal und läuft weiter, und sein nächster Lauf wird überwacht wie der erste. [Bekannte Grenzen](#8-bekannte-grenzen) nennt, was ein hartes Beenden hinterlässt.

### Eine Eingabe mit Teilen

`hello greet-all` grüßt mehrere Personen in einem Aufruf. Seine Eingabe ist eine Liste von Objekten, also kommt sie über `--input`. Zwei neue Teile:

- **Ein Pfad unterhalb eines Feldes**: `.at()` nimmt statt eines Feldes eine Liste. Der erste Teil ist das Feld, und jeder weitere Teil ist ein Schlüssel oder ein Index. So nennt ein Problem genau den Teil, der falsch ist.
- **Ein angemeldetes Schema**: ein Schema, das ein Aufrufer schreibt und das kein Befehl als Ganzes nimmt. Das Tool meldet es unter einem Namen an, und `schema` gibt es aus.

Eine Person ist ein solches Schema. Der Befehl nimmt eine Liste davon:

```ts
const Person = z.object({
  name: z.string().describe('who to greet'),
  lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
});

const twice = code('NAME_TWICE', 'fix', 'Name each person once');

const greetAll = read({
  description: 'greets several people',
  input: z.object({ people: z.array(Person).describe('the people to greet') }),
  example: { people: [{ name: 'Ada', lang: 'de' }] },
  output: z.object({ greetings: z.array(z.string()) }),
  run: ({ people }, { refuse }) => {
    const [first, ...rest] = people.flatMap((person, i) =>
      people.findIndex(p => p.name === person.name) < i
        ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
        : [],
    );
    if (first !== undefined) return refuse(first, ...rest);
    return { greetings: people.map(person => `${hellos[person.lang]}, ${person.name}!`) };
  },
});
```

Das Tool listet das Schema in `schemas`, unter dem Wort, das es benennt:

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  schemas: { person: Person },
  commands: { 'greet-all': greetAll },
});
```

**Ein Name, der zweimal kommt.** Das Schema kann diese Regel nicht sagen, also sagt sie der Handler, und er zeigt auf die zweite Stelle, an der der Name steht:

```console
$ hello greet-all --input '{"people":[{"name":"Ada"},{"name":"Bob"},{"name":"Ada"}]}' | jq -c '.issues[0] | {code, path}'
{"code":"NAME_TWICE","path":"people.2.name"}
```

- Die Antwort schreibt den Pfad mit Punkten. Ein Index ist eine Zahl, in der Liste und im Pfad.
- Der erste Teil wird geprüft wie ein flacher Pfad: `.at(['persons', 2, 'name'], message)` kompiliert nicht.
- Die flache Form bleibt. `.at('people', message)` ist das Problem am Feld selbst.
- Hat das Feld eine Quelle, bekommt ein Problem an einem Eintrag eines Feldes, das eine Liste hält, etwa `labels.1`, den Befehl, der die Werte listet, denn die Liste sagt, was jeder Eintrag sein darf. Ein Problem an einem tieferen Teil bekommt keinen Befehl aus dieser Quelle: Die Liste hilft dort nicht. Ein `after` für seinen Code oder ein `.next()` am Problem nennt weiter einen.

**Ein angemeldetes Schema in `schema`.** `hello schema` listet die angemeldeten Schemas neben den Befehlen, und `hello schema person` gibt eines als JSON Schema aus:

```console
$ hello schema | jq -c '.result.schemas'
[{"name":"person"}]
$ hello schema person | jq -c '.result.schema.required'
["name"]
```

**Ein Teil, der sein Schema nicht erfüllt.** adx lehnt ihn mit `INVALID_INPUT` ab, an derselben Art von Pfad. Der Teil liegt in einem angemeldeten Schema, also zeigt der Schritt des Problems, in seinem `next`, dieses Schema, nicht die ganze Eingabe des Befehls:

```console
$ hello greet-all --input '{"people":[{"name":"Ada","lang":"xx"}]}' | jq -c '.issues[0] | {code, path, command: .next[0].command}'
{"code":"INVALID_INPUT","path":"people.0.lang","command":"hello schema person"}
```

- adx erkennt den Teil am Schema-Wert: Dasselbe `Person` steht in `schemas` und in der Eingabe.
- Die ganze Eingabe eines Befehls braucht kein angemeldetes Schema. `hello schema greet-all` gibt sie schon aus.
- Ein angemeldetes Schema ist auch der Ort für eine Datei, die jemand von Hand bearbeitet. So zeigt `schema`, was die Datei enthalten darf.
- Ein Schlüssel von `schemas` ist ein Wort, und ein angemeldetes Schema und ein Befehl können kein Wort teilen. Das ist ein `DECLARATION`-Fehler beim Start.
- Die Startantwort listet keine angemeldeten Schemas und hält keine Daten des Tools: Sie nennt die Befehle und die ersten Schritte. Daten kommen aus einem Befehl.

**Ein Teil, den nur der Handler prüfen kann.** Manche Teile haben ein Schema, das von gespeicherten Daten abhängt. Angenommen, ein Freund ist ein Kollege oder ein Verwandter, und was ein Aufrufer über einen Freund sagt, hängt von dieser Art ab:

```ts
// What a caller says about a friend, by the kind of friend. No command takes one whole.
const Colleague = z.object({ team: z.string().describe('the team you share') });
const Relative = z.object({ relation: z.string().describe('such as aunt or cousin') });
const ABOUT = { colleague: Colleague, relative: Relative };
```

Das Schema der Eingabe kann die Art nicht kennen, also sagt es für `about` nur `z.unknown()`. Der Handler prüft den Teil mit `check`, sobald er den Freund gelesen hat:

```ts
plan: {
  output: Written,
  run: async ({ name, about }, { files, refuse }) => {
    const friend = await friendFile(name).json(LIMIT, Friend);
    // The stored kind picks the schema, so the schema of the input cannot check this part.
    const said = check(ABOUT[friend.kind], about, ['about']);
    if (said.issues !== null) return refuse(...said.issues);
    const described = JSON.stringify({ ...friend, about: said.data });
    return files.update(friendFile(name), LIMIT, () => described);
  },
},
```

```console
$ hello friends describe --name ada --input '{"about":{"team":7}}' | jq -c '.issues[0] | {code, path, command: .next[0].command}'
{"code":"INVALID_INPUT","path":"about.team","command":"hello schema colleague"}
```

- `check(schema, value, path)` antwortet `{ data, issues }`: der geprüfte Wert mit `issues: null`, oder `data: null` mit mindestens einem Problem.
- Jedes Problem hat den Code `INVALID_INPUT`, wie die Probleme aus adx' eigener Prüfung. Es steht an dem Pfad, den du angibst, plus der Stelle im Teil.
- Der Pfad ist eine Liste, die mit einem Feld des Befehls beginnt, wie bei `.at()`.
- Das Tool listet `colleague` und `relative` in `schemas`, also zeigt der Schritt des Problems, in seinem `next`, dieses Schema. Bei einem Schema, das das Tool nicht listet, zeigt der Schritt die Eingabe des Befehls, der lief.
- `check` lehnt nichts ab. Der Handler gibt `refuse(...)` zurück, und ein `refuse` nimmt die Probleme mehrerer Prüfungen.

Ein geprüftes Schema, das das Tool nicht listet, kann ein gelistetes nennen, mit einem vierten Argument. `friends card` prüft eine Karte gegen das Schema, das die Art des Freundes nimmt: Ein Kollege bekommt 80 Zeichen, ein Verwandter 400. Das Tool listet keine Karte pro Art, aber es listet `card`, das beide zeigt:

```ts
const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
```

- `as` nimmt ein Schema, das das Tool in `schemas` listet, den Wert selbst und nicht seinen Namen.
- Der Schritt jedes Problems, in seinem `next`, zeigt dann dieses Schema: hier `hello schema card`.
- `as` ändert nur den Befehl. Der Wert wird weiter gegen das erste Argument geprüft.

**Ein Schritt zu `schema`.** Ein Schritt kommt aus einem Befehl, und `schema` ist adx' eigener Befehl. `schema.step(name)` ist der Schritt dorthin. `friends add` nennt zuerst das Schema, das der nächste Aufruf nimmt, und dann diesen Aufruf:

```ts
next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
```

```console
$ hello friends add --name ada --kind colleague | jq -r '.next[].command'
hello schema colleague
hello friends describe --name ada
```

- Der Name ist ein angemeldetes Schema oder ein Befehl, so wie ein Aufrufer ihn nach `schema` schreibt.
- Ein Name, den `schema` nicht kennt, ist ein `DECLARATION`-Fehler. Die Schritte eines `after` für einen Code prüft adx beim Start. Einen Schritt, den eine Funktion während eines Aufrufs baut, in `start`, `next`, `after` oder an einem Issue, prüft adx, wenn der Aufruf den Schritt schreibt.

### Gespeicherte Daten, die ihr Format ändern

Ein Tool ändert sich, und mit ihm die Felder, die es speichert. `hello` 0.2 hat eine Sprache pro Freund gespeichert. `hello` 0.3 speichert mehrere. Das Verzeichnis der Person enthält dann Dateien beider Versionen der Daten.

`stored` gibt einer Art gespeicherter Daten eine Version. `.migrate` deklariert eine ältere Version und den Schritt zur nächsten:

```ts
const FriendV1 = z.object({ name: id(), lang: z.string() });
const FriendV2 = z.object({ name: id(), langs: z.array(z.string()) });

const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));
```

Liste jede Datenart im Tool. `hello schema` zeigt dann die Nummer, in der jede Datenart geschrieben wird, und das Testkit prüft sie. Beim Start sieht adx nicht, welche Datenarten ein Handler liest oder schreibt. Eine Datenart, die fehlt, wird darum beim Aufruf abgelehnt, als `DECLARATION`-Bug, sobald `file.json`, `parse` oder `stringify` auf sie trifft. Ein `stringify` in `plan` wird abgelehnt, bevor etwas geschrieben ist; eines in `apply` kommt, nachdem die Dateien des Plans geschrieben sind, und der Zustand der Ablehnung nennt sie.

```ts
stored: [Friend],
```

Dann lies und schreibe über die Datenart. `friends show` liest, und `friends learn` fügt einem Freund eine Sprache hinzu:

```ts
run: ({ name }) => friendFile(name).json(LIMIT, Friend),
```

```ts
plan: {
  output: Written,
  run: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => {
      const friend = Friend.parse(old);
      return Friend.stringify({ ...friend, langs: [...friend.langs, lang] });
    }),
},
```

- `Friend.stringify` schreibt `"version": 2` in den Text. `Friend.parse` und `file.json` lesen es zurück. Eine Datei ohne das Feld ist Version 1.
- Ein Lesen wandelt eine ältere Datei nur im Speicher um. Der nächste echte Schreibvorgang legt die neue Version ab.
- Eine Datei in einer neueren Version wird mit `NEWER_VERSION` abgelehnt, Aktion `ask`. So schreibt ein altes Tool nie eine Datei ohne die Felder zurück, die es nicht kennt.
- Eine Datei, die ihr Schema nicht erfüllt, wird mit `STORED_INVALID` abgelehnt, Aktion `ask`. adx rät nie.

```console
$ cat ~/.hello/friends/ada.json
{"name":"ada","lang":"de"}
$ hello friends show --name ada | jq -c '.result'
{"name":"ada","langs":["de"]}
$ hello friends learn --name ada --lang eo | jq -c '.code'
"APPLIED"
$ cat ~/.hello/friends/ada.json
{"version":2,"name":"ada","langs":["de","eo"]}
```

Die Nummer zählt die Version einer Datenart, nicht das Release des Tools:

- Du erhöhst sie von Hand, und nur, wenn sich die gespeicherten Felder ändern.
- Sie sinkt nie und wird nie zweimal vergeben. Auch eine Beta, die die Felder ändert, nimmt die nächste Nummer.
- Jede Datenart hat ihre eigene Nummer. Eine Änderung an einer Datenart `template` lässt die `friend`-Dateien unberührt.

Gibt es mehrere ältere Versionen, nenne sie vom neuesten abwärts. Jeder Schritt antwortet mit der Version nach ihm:

```ts
const Friend3 = stored('friend', 3, FriendV3)
  .migrate(2, FriendV2, old => ({ ...old, nick: old.name }))
  .migrate(1, FriendV1, old => ({ name: old.name, langs: [old.lang] }));
```

Das Testkit bewacht die Nummer. Bei seinem ersten Lauf schreibt es einen Fingerabdruck jedes gespeicherten Schemas, pro Version, in eine Datei neben der `package.json`. Checke diese Datei ein. Danach vergleicht das Testkit nur noch. Ändert sich ein Schema, aber nicht seine Nummer, schlägt der Test fehl:

```console
✖ hello keeps the agent rules > stored data
  friend: the schema changed, but its version is still 2.
  Raise it to 3 and add .migrate(2, ...) for the old files.
```

### Dein Tool testen

Das Testkit, `@honeyglass/adx/test`, prüft jeden Befehl deines Tools auf das Verhalten, das diese Anleitung beschreibt: mehrere Fehler in einem Aufruf, jede Option leer gelassen, unbekannte Felder, ein Wert außerhalb jeder Liste, Probeläufe, die nichts ändern, Schritte, die laufen, Hinweise, die laufen, Antworten, die zum Schema passen, das `schema` zeigt. Du gibst ihm, was nur du weißt: Startdateien, Mock-Server und Variablen. Es läuft auf `node:test`, also ist nichts weiter zu installieren.

Hier ist die Testdatei für `tracker`, `tests/tracker.test.ts`. Sie importiert das Tool aus `cli/` und einzelne Befehle aus ihrem Feature:

```ts
import { tracker } from '../cli/tracker.ts';
import { api } from '../core/tracker.ts';
import { create } from '../tickets/create.ts';
import { tickets } from '../tickets/list.ts';
```

Zuerst der Mock-Server, eine Tabelle von Routen:

```ts
const ticket = {
  id: 'CW-112',
  title: 'Totals round twice',
  state: 'open',
  labels: ['bug'],
  body: '',
};
const projectPath = '/projects/checkout-web';
```

```ts
const routes = {
  'GET /user': { login: 'ada', active: true },
  'GET /stats': { open: 73, closed: 412 },
  [`GET ${projectPath}/stats`]: { open: 73, closed: 412 },
  'GET /projects': [{ name: 'checkout-web' }],
  [`GET ${projectPath}/labels`]: [{ name: 'bug' }, { name: 'payments' }],
  [`GET ${projectPath}/teams`]: [{ name: 'web' }],
  [`GET ${projectPath}/teams/web/milestones`]: [{ name: 'q3' }],
  [`GET ${projectPath}/tickets`]: { items: [ticket], total: 1 },
  [`GET ${projectPath}/tickets/CW-112`]: ticket,
  [`POST ${projectPath}/tickets`]: { ...ticket, id: 'CW-132' },
  [`PATCH ${projectPath}/tickets/CW-112`]: { ...ticket, state: 'closed' },
};
```

Dann die Samples und die Tests. `conformance`, `mock` und `reply` sind Importe aus `@honeyglass/adx/test`:

```ts
const samples = {
  env: { TRACKER_TOKEN: 'test-token' },
  mocks: [mock(api, routes)],
};

test('tracker keeps the agent rules', t => conformance(t, tracker, samples));

test('the program keeps them too', t => conformance(t, ['node', 'bin/tracker.ts'], samples));
```

```ts
test('a busy server is a retry', async () => {
  const busy = mock(api, {
    'GET /projects': [{ name: 'checkout-web' }],
    [`GET ${projectPath}/tickets`]: reply(503),
  });
  const answer = await tickets.invoke({ project: 'checkout-web' }, { ...samples, mocks: [busy] });
  assert.equal(answer.action, 'retry');
  assert.equal(answer.issues[0]?.code, 'SERVER_BUSY');
  assert.equal(answer.state, 'Nothing was changed.');
});
```

Ein Mock eines öffentlichen Remotes nennt in jeder Route die ganze URL, etwa `'GET https://jobs.example.com/1'`: ein Text antwortet als er selbst, Bytes als Bytes. `reply` nimmt als drittes Argument die Header seiner Serverantwort, so kann ein Mock weiterleiten: `reply(302, undefined, { location: '/2' })`. Es schreibt jeden Namen klein, wie das Netz, also leitet auch `Location` weiter. adx prüft die URL jedes Sprungs an ihrem Text; ein Hostname wird nur im echten Netz aufgelöst.

**Auch ein Programm hat einen Mock.** `mock(soffice, { 'cv.pdf': PDF })` nennt die Dateien, die das Programm hinterlässt, als Bytes nach ihrem Ort im Verzeichnis des Laufs. adx spielt das Programm: Es legt das Verzeichnis an, schreibt `inputs`, legt die Dateien anstelle des Starts hin und liest `target` zurück. Ein falsches `inputs` oder ein Mock, dem `target` fehlt, scheitert im Test also wie in echt. Eine Datei, die ein Mock hinterlässt, ist ein Ort wie ein Schlüssel von `inputs`: Ein Literal, das keinen nennt, kompiliert nicht, und keiner liegt unter einem anderen oder unter einem Schlüssel von `inputs`. Ein Verzeichnis von `soffice.dir(...)` ist unter einem Mock ein leeres Verzeichnis, denn der Mock steht für das ganze Programm, das dort, wo der Test läuft, nicht installiert sein muss. Die drei Arten, wie ein Lauf scheitert, sind ebenfalls Daten: `exit(1, 'no such file')`, ein Import neben `reply`, spielt einen Lauf, der mit diesem Code endete, einer ganzen Zahl von 0 bis 255, und das nach stderr schrieb; `'missing'` ein Programm an keinem seiner Pfade; `'timeout'` einen Lauf, den adx angehalten hat, ohne zu warten.

```ts
const PDF = new TextEncoder().encode('%PDF-1.7');
const samples = {
  seed: { here: 'tests/seed' }, // the seed holds cv.docx
  mocks: [mock(soffice, { 'cv.pdf': PDF })],
};
```

```ts
test('a run that fails says what the program said', async () => {
  const broken = mock(soffice, exit(1, 'Error: source file could not be loaded'));
  const answer = await pdf.invoke(
    { docx: 'cv.docx', out: 'cv.pdf' },
    { ...samples, mocks: [broken] },
  );
  assert.equal(answer.issues[0]?.code, 'CONVERSION_FAILED');
  assert.equal(answer.issues[0]?.path, 'docx');
});
```

Unter dem Kit ist ein Programm geschlossen wie das Netz: Nur sein Mock läuft. Der Lauf eines Programms ohne Mock wird als `DECLARATION`-Fehler abgelehnt, der den fehlenden Mock nennt, und eine Probe, die darauf trifft, zählt als "not probed". Ein Mock erreicht auch ein Tool, das das Kit als Programm ausführt, ohne dass du etwas einrichtest: Das Kit antwortet für ihn auf dem lokalen Port, auf dem es seine Mocks bedient. Ein Test darf das echte Programm laufen lassen, für eine Prüfung gegen es: `programs` in den Optionen von `run` nennt die Programme, die wirklich starten.

```ts
test('the real program sets the page', async () => {
  const argv = ['pdf', '--docx', 'cv.docx', '--out', 'cv.pdf'];
  const { exitCode } = await run(docs, argv, { seed: samples.seed, programs: [soffice] });
  assert.equal(exitCode, 0);
});
```

Die gültigen Aufrufe kommen aus den Beispielen deiner Befehle. Der Mock muss sie also beantworten: `CW-112`, das Label `bug`, das Team `web` und der Meilenstein `q3` stehen an beiden Stellen.

```console
$ node --test
▶ tracker keeps the agent rules
  ✔ start answer
  ✔ schema at run time
  ✔ raw JSON input
  ✔ dry runs
  ✔ nothing passes silently
  ...
✔ tracker keeps the agent rules (412ms)
✔ the program keeps them too (2.9s)
✔ a busy server is a retry (14ms)
```

**`conformance` mit einem Tool** führt jede Prüfung im selben Prozess aus, jede in einem frischen Testverzeichnis. Es vergleicht das Verzeichnis vor und nach jedem Aufruf. Ein Probelauf, der eine Datei geschrieben hat, schlägt also fehl. Der Mock sitzt hinter einem Rekorder. So sieht das Testkit, dass ein Probelauf von `ticket create` kein `POST` gesendet hat. Das Testkit beobachtet auch stdout. Eine vergessene Debug-Zeile lässt den Test fehlschlagen:

```console
✖ JSON when piped
  tracker ticket create --project checkout-web --label wrote 33 bytes to stdout beside its answer:
  labels [ { name: 'bug', description: '' }, ... ]
```

**`conformance` mit einer Kommandozeile** führt dieselben Prüfungen gegen das echte Programm aus, gestartet als Prozess in einem frischen Testverzeichnis für Home, Temp und Arbeitsverzeichnis. Es liest `tracker schema` und leitet jeden Aufruf daraus ab. So fängt es auch, was nur der Prozess tut, etwa ein Schreiben auf den Dateideskriptor von stdout, das adx nicht sieht. Es stellt die Mocks auf einem lokalen Port bereit und richtet `TRACKER_URL` darauf. Ein Build-Schritt ist vorher nicht nötig: Node führt `bin/tracker.ts` aus, wie es ist.

**Genannte Befehle.** Das Testkit zerlegt jeden Befehl, den das Tool nennt, in einem `next`-Schritt oder in einem Problem, mit `unbash` in Shell-Wörter. Dann prüft es, dass adx jeden Aufruf kennt: den Befehl, jede Option und jeden Wert. Ein Schritt ohne `requires` muss so laufen, wie er dasteht.

**`invoke`** führt einen Befehl ohne argv und ohne stdout aus und antwortet mit demselben Objekt, das das Tool ausgibt. Es ist eine Methode des Befehls-Handles, also ist seine Eingabe typisiert: `tickets.invoke({ projekt: 'checkout-web' })` kompiliert nicht. Ein Befehl läuft als Teil seines Tools. Darum importiert die Testdatei auch das Tool. Nutze es für die Fälle, die nur du kennst, etwa einen überlasteten Server. Sein zweites Argument nimmt die Samples, die es liest: `env`, `mocks` und `seed`. Eine Option von adx ist ein Feld der Eingabe, wie auf jedem Weg ohne Befehlszeile: `dryRun` für einen `effect`, `replace` für einen `effect`, der `--replace` nimmt, `fields` für ein `read` und eine `list`, `cursor` für eine `list`; das Feld einer Option, die seiner Art fehlt, kompiliert nicht. Wie jeder Aufruf prüft `invoke` zuerst den Aufbau des Tools, also antwortet ein Fehler darin mit `DECLARATION`. Ein Befehl kennt die Roots seines Tools nicht als Typ, also kompiliert ein Name in seinem `seed`, der kein Root ist; die Antwort lehnt ihn ab.

**Ein Tool mit einem Datenverzeichnis** nennt einen `seed`: ein Verzeichnis pro Root, nach dem Namen des Roots, mit den Dateien, die das Tool dort vorfinden soll, etwa `{ home: 'tests/seed/home', files: 'tests/seed/files' }`. Das Testkit kopiert jeden in das Verzeichnis seines Roots im Testverzeichnis jeder Prüfung; der Seed eines Roots aus einer Markierung oder `cwd` kommt in das Arbeitsverzeichnis, das das Kit anlegt. Ein Root ohne Seed beginnt leer. Ein Name, der kein Root des Tools ist, kompiliert in den Samples eines Tools nicht, außer wo [Bekannte Grenzen](#8-bekannte-grenzen) es sagt, und wird abgelehnt, bevor eine Prüfung läuft, auch für eine Befehlszeile. Ein Aufruf, der einen Root verschiebt, den das Testkit befüllt hat, über seine Variable oder seine Option, lehnt den Seed als `INVALID_INPUT` an `seed.<root>` ab: Das Testkit füllt kein Verzeichnis, das der Test nennt. Dieses Tool nennt auch einen `skill`, also nennen die Samples seine `SKILL.md` als `skillFile`:

```ts
const samples = { seed: { home: 'tests/seed' }, skillFile: 'SKILL.md' }; // the seed holds the friend ada

test('hello keeps the agent rules', t => conformance(t, hello, samples));

test('a taken name needs --replace', async () => {
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, samples);
  assert.equal(refused.issues[0]?.code, 'ALREADY_EXISTS');
  const replaced = await add.invoke({ ...friend, replace: true }, samples);
  assert.equal(replaced.result?.replaces, true);
});
```

**`run`** führt einen ganzen Aufruf im Prozess des Tests aus, von den Argumenten bis zum Exit-Code. Es ist ein weiterer Import aus `@honeyglass/adx/test`. Nutze es für das, was nur ein ganzer Aufruf zeigt: den Text, den eine Person liest, eine Eingabe über stdin, eine Gruppe allein, den Exit-Code. Es antwortet mit `exitCode`, `stdout` und `stderr`, dem Exit-Code und dem, was der Aufruf auf stdout und auf stderr geschrieben hat:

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

test('the input can come through stdin', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const { stdout } = await run(hello, ['greet', '--input', '-'], { ...samples, stdin });
  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');
});
```

- Seine Optionen nehmen die Samples und die drei Dinge, die ein Aufruf aus seiner Umgebung bekommt.
- `tty` sagt, ob stdout ein Terminal ist. `true` antwortet mit Text. Der Standard ist `false`, also JSON.
- `stdin` ist der Text, den der Aufruf liest. Der Standard ist `null`: Nichts kommt über eine Pipe.
- `cwd` ist das Arbeitsverzeichnis. Der Standard ist ein frisches Testverzeichnis.
- `programs` nennt die deklarierten Programme, die wirklich laufen. Jedes andere läuft nur als sein Mock.
- Das Datenverzeichnis ist ein Testverzeichnis, in das der Seed seines Roots kopiert ist, wie in jeder Prüfung.
- `run` startet kein Programm, also kosten viele Aufrufe wenig. Es zeigt nicht, was nur der Prozess tut. `conformance` mit einer Kommandozeile bleibt der Test des echten Programms.

Vier weitere Prüfungen laufen, wenn das Tool ihren Gegenstand hat:

- **Der Skill.** Nennt das Tool einen `skill`, muss die `SKILL.md` existieren, die `samples.skillFile` nennt, und mit einem Frontmatter beginnen, das `name` und `description` hat.
- **Gespeicherte Daten.** Jedes Schema einer `stored`-Datenart muss zum Fingerabdruck passen, der für seine Version eingecheckt ist.
- **`--replace`.** Ein Effekt, der `--replace` listet und in keiner Prüfung ein `files.write` vormerkt, schlägt fehl, mit der Lösung: `replace: false` ergänzen.
- **`--fields`.** Ein `read` oder eine `list`, die neben dem Feld, das `--fields` nennt, ein weiteres beantwortet oder deren `--fields` allein keine Felder listet, schlägt fehl. Das Kit ruft jeden Befehl mit seinem Beispiel und dem ersten Feld auf, das `--fields` listet.

Dieselbe Prüfung läuft als Befehl, für CI oder für ein Tool, das jemand anderes auf adx gebaut hat:

```console
$ pnpm exec adxcheck report --env TRACKER_TOKEN=test-token -- node bin/tracker.ts
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  Raw JSON input           not probed   7 calls reached "tracker", which no mock stands for
  Schema at run time       met
  JSON when piped          met
  Input hardening          met
  Dry runs                 not probed   no recorder for "tracker": pass a mock to probe sends; 3 calls reached "tracker", which no mock stands for
  Agent skill              none named
  Checks in layers         not probed   no probe tells which layer refused a call
  Errors with a hint       not probed   no probe judges whether a hint says what to change
  All or nothing           not probed   no probe makes a write fail halfway
  Exit codes 0, 1, 2       not probed   35 calls reached "tracker", which no mock stands for, so their exit codes show nothing
  Plan before the file     not probed   no probe compares a plan with the file it writes
  Hints that run           not probed   12 calls reached "tracker", which no mock stands for; TICKET_NOT_FOUND, STILL_OPEN, PROJECT_ARCHIVED, USER_INACTIVE were never raised; 3 calls reached "tracker", which no mock stands for
  Options that list        not probed   6 calls reached "tracker", which no mock stands for
  Next steps               met
  Nothing passes silently  met
  Context discipline       not probed   4 calls reached "tracker", which no mock stands for
```

Er antwortet mit einer Zeile pro Agent-DX-Regel, in der Reihenfolge der README: als Text an einem Terminal, wie oben, und als JSON in der Pipe, wie ein Tool von adx antwortet. `report` berichtet nur und endet mit 0. `adxcheck run` lehnt stattdessen ab: Jede nicht erfüllte Regel ist eine Ablehnung mit Exit 1, `RULE_NOT_MET`, ein Problem pro nicht erfüllter Regel, dessen Meldung mit dem Aufruf beginnt, der es gezeigt hat. Der Schritt des Problems, in seinem `next`, führt `adxcheck run` noch einmal aus, nie den Aufruf selbst, der das echte Tool ausführen würde. Sind alle geprüften Regeln erfüllt, antwortet `run` mit denselben Zeilen und endet mit 0. `adxcheck` allein oder mit `--help` sagt, was es nimmt. Das Kit exportiert denselben Befehl als `adxcheck(args, options)`: ein Aufruf im Prozess des Tests, der wie `run()` des Kits mit `exitCode`, `stdout` und `stderr` antwortet und `tty` nimmt. Der Standard ist `false`, also JSON.

- `--env NAME=value`, einmal pro Variable: die Variablen des Programms. Es sieht keine andere Variable von dir.
- `--seed ROOT=directory`, einmal pro Root: die Dateien, die das Verzeichnis dieses Roots in jeder Prüfung hält, wie `seed` in den Samples. Ein Root, den das Programm nicht hat, wird abgelehnt, bevor eine Prüfung läuft.
- `--skill-file <path>`: die `SKILL.md` des Repositorys, wie `skillFile` in den Samples. Ohne sie lautet die Zeile eines Tools, das einen Skill nennt, "not probed", mit "pass --skill-file". adxcheck liest nie dein eigenes Home.
- `--output text` oder `--output json`: erzwingt die Form, wie bei jedem Tool.
- `--` steht vor der Befehlszeile des Tools.

Eine Variable, die das Kit selbst setzt, etwa `HOME`, `TMPDIR` oder `ADX_MOCKS_ONLY`, kann nicht über `--env` kommen, und ein Seed muss ein Verzeichnis sein; beides wird abgelehnt, bevor eine Prüfung läuft.

Ein Mock ist ein Wert eines Tests, also hat eine Befehlszeile keinen. Eine Anfrage über eine Remote von adx erreicht dann keinen Server, und ein Aufruf, der eine stellt, lässt seine Regel "not probed", statt sie scheitern zu lassen.

> [!WARNING]
> Das Test-Kit schließt nur die Anfragen, die über eine Remote von adx gehen, und die Programme, die ein Tool deklariert. Unter dem Kit (`run`, `invoke`, `conformance`, `adxcheck`) geht eine solche Anfrage nur an einen Mock, den das Kit selbst gestartet hat; jede andere URL wird abgelehnt, auch die Maschine selbst, denn auch ein Tunnel zur Produktion liegt dort. Ein Handler, der selbst `fetch` aufruft, oder ein Programm, das nicht auf adx gebaut ist, erreicht das Netz, mit jedem Token, das du ihm gibst, und ein Handler, der ein Programm selbst startet, mit `node:child_process`, startet das echte.

"Not probed" ist ehrlich: Die Blackbox ohne Mock-Server kann nicht sehen, ob ein Probelauf sendet, und ein Code, den keine Prüfung ausgelöst hat, kann nicht beweisen, dass sein Hinweis läuft. Löse solche Codes in einem eigenen Test aus, und gib dem Tracker dort seine Mocks. Vier Regeln sind in jedem Tool "not probed": Keine Prüfung kann sehen, welche Schicht einen Aufruf abgelehnt hat, die Worte eines Hinweises beurteilen, ein Schreiben mittendrin scheitern lassen oder einen Plan gegen seine Datei halten. "None named" ist auch ehrlich: Der Agent-Skill gehört dir, und adx zählt ein Tool ohne Skill nicht so, als hätte es diese Regel erfüllt.

## 6. Was jedes Tool bekommt

**Aufrufe**

- `tool`: Name, Version, was das Tool tut (`description`), der Name des Skills oder `null`, die Befehle und die ersten Schritte.
- `tool <group>`: die Befehle der Gruppe.
- `tool schema`: jeder Befehl, die angemeldeten Schemas, die Optionen, die adx jeder Art von Befehl gibt, die vier Aktionen, jeder Code mit Aktion und Hinweis, erst die von adx, dann die des Tools, die Roots mit dem, was jeder hält, seinem Standardort, Variable und Option, die Remotes mit Namen, die Variablen, die Programme mit ihren Pfaden und Grenzen, die gespeicherten Datenarten mit ihrer Version, die Grenzen, an die ein Aufruf stößt, etwa die Größe der Eingabe über stdin und einer Seite, und das Zeitlimit eines Versuchs einer Anfrage, die Versuche und die Pause dazwischen.
- `tool schema <command>`: das Eingabeschema, die Optionen, die der Befehl nimmt, die Felder der Eingabe zuerst darunter, jedes mit `global` oder `lists` markiert, wo das gilt, das `listing` einer Liste mit ihrem Schlüssel, den Feldern ihrer Kurzform und ihrer Seitengröße, `replace: 'always'` eines Effekts, der eine abgeleitete Datei ersetzt, das Beispiel, das Schema seiner ganzen Antwort als `answer`, ein Ergebnis, das `--fields` oder die Kurzform einer Liste kürzen kann, als `anyOf` aus zwei Formen: das ganze Objekt, dessen `required` die Felder nennt, die es immer hat, und das gekürzte Objekt, in dem jedes Feld optional ist; es beschreibt die Antwort des Befehls, nicht die Antworten einer Option allein oder von `--help`.
- `tool schema <name>`: ein angemeldetes Schema als JSON Schema.
- `tool <command> --help`: dasselbe JSON wie `tool schema <command>`, und am Terminal ein Text für Menschen.
- `tool --version`: die Version, als Feld `version` des Ergebnisses (`{ "version": "0.1.0" }`).

Routing und Hilfe kommen aus der Befehlstabelle von adx, die die `commands` deines Tools füllen. Einen Hilfetext schreibst du nicht.

**Optionen**

- `--input '{...}'`, an jedem Befehl: die Eingabe als ein Objekt. `--input -` liest sie von stdin.
- `--output text` oder `--output json`, an jedem Befehl: erzwingt die Form. Sonst Text am Terminal, JSON in der Pipe.
- `--dry-run`, an jedem `effect`: führt nur `plan` aus und antwortet `"code": "PLANNED"`.
- `--replace`, an einem `effect` ohne `replace: false` oder `replace: 'always'`: erlaubt `files.write`, eine vorhandene Datei zu ersetzen.
- `--fields a,b`, an einer `list` und an einem `read`: die genannten Felder, jedes ganz. Allein listet es die Felder. Ein `output`, das den ganzen Wert ändern kann, etwa eines, das mit `.transform()` endet, hat keine Felder zum Kürzen; eines, das mit einem `.pipe()` in ein Objekt endet, wird nach den Feldern dieses Objekts gekürzt, und eine Transformation an einem Feld hält das Kürzen nicht auf.
- `--cursor <cursor>`, an einer `list`: der `nextCursor` der vorigen Antwort.
- `--home <directory>`, an jedem Befehl eines Tools mit einem solchen Root und am allein aufgerufenen Tool: verschiebt den Root. Die Option heißt wie der Root. Eine allein aufgerufene Gruppe, `schema` und `--version` lehnen sie mit `UNKNOWN_OPTION` ab, da sie dort nichts ändert.
- `--<option>` allein, für ein Feld mit einer Liste: listet seine Werte oder nennt den Befehl, der das tut.

**Wie adx einen Aufruf liest**

adx nutzt kein CLI-Framework. Es liest die Argumente mit `util.parseArgs` von Node im nachsichtigen Modus und prüft jedes Token selbst:

- Befehlswörter stehen vorn, Optionen danach: `tracker ticket list --project checkout-web`.
- Ein Feld wird zu einer Option mit demselben Namen, in Kebab-Case: Das Feld `dueDate` ist `--due-date`.
- Ein boolesches Feld ist eine Option vom Typ `boolean`: `--strict` setzt es, und es nimmt keinen Wert. Eine Zahl wird aus ihrem Text gelesen.
- `--name=value` wirkt wie `--name value`. So gibt man einen Wert, der mit einem Bindestrich beginnt.
- Eine Option, auf die eine weitere Option folgt, gilt als ohne Wert gegeben.
- Eine unbekannte Option wird gesammelt, und das Lesen geht weiter. Alle Fehler eines Aufrufs kommen in einer Antwort zurück.
- Eine Option darf nur für ein Array-Feld mehrfach kommen, etwa `--label bug --label payments`.
- Optionen und `--input` füllen ein Objekt. Ein Feld, das beide geben, wird mit `REPEATED_OPTION` abgelehnt.
- Objekte und Arrays von Objekten gehen nur über `--input` hinein.
- Ein Feld darf nicht wie eine Option heißen, die adx seinem Befehl gibt. `input`, `output` und `help` sind an jedem Befehl vergeben, `cursor` an einem `list`, und `fields` an einem `list` und an einem `read`. Ein `effect` darf also ein Feld `cursor` nennen. `dry-run` und `replace` sind Optionen nur eines `effect`, aber ihre Namen sind auch an jedem Befehl vergeben. `version` ist an jedem Befehl frei, denn `--version` gehört zum Tool allein. Ein Zusammenstoß kompiliert nicht: Der Compiler meldet ihn am `input` des Befehls. Ein globales Feld erreicht jede Art von Befehl, also nimmt es keinen dieser Namen.
- Ein Feld darf auch nicht wie ein Root heißen, etwa `home`. Das ist ein `DECLARATION`-Fehler beim Start. Benenne das Feld um, oder den Root.

**Befehle, die adx nennt**

Jeder Befehl in einem Schritt oder in einem Problem ist vollständig. So kann ein Agent ihn Wort für Wort ausführen:

- Ein Schritt, den du schreibst, trägt die Felder, die du ihm gegeben hast. Als Schritt eines Problems, in seinem `next`, trägt er auch die Felder, die er mit `.carry` aus dem abgelehnten Aufruf nimmt. Mit `.lists` nennt er die Option eines Feldes ohne Wert.
- Ein Befehl, den adx ableitet, trägt die Felder des Aufrufs, die der genannte Befehl unter demselben Namen hat, ein globales Feld davon nur, wenn der Aufruf dieses globale Feld auch nimmt. Abgeleitete Befehle sind die Liste der Werte eines Feldes, die folgende Seite und der Detailbefehl einer Liste.
- Jeder genannte Befehl trägt die globalen Felder, die der Aufruf und das Ziel beide nehmen, und das Datenverzeichnis, wenn es nicht das Standardverzeichnis ist.
- Jeder Wert steht für die Shell in Anführungszeichen. Ein Zeichen zeigt sich nur dann als es selbst, wenn es ein Buchstabe, ein kombinierendes Zeichen, eine Zahl, ein Satzzeichen, ein Symbol oder das einfache Leerzeichen ist, nach seiner Unicode-Kategorie, und kein Zeichen, das Unicode als zu übergehen markiert, etwa die Hangul-Füllzeichen, die sich als nichts zeigen. So stehen ein zerlegtes ü, die Vokalzeichen der Devanagari und `½`, wie sie sind: `--file 'Jürgen.png'` (u und U+0308, wie macOS es schreibt). Ein Wert mit einem anderen Zeichen, etwa einem Zeilenumbruch, ESC, einem Leerzeichen ohne Breite oder U+202E, das den Rest einer Zeile umdreht, steht in `$'...'` mit den Bytes dieses Zeichens: `--name $'bidi\342\200\256evil'`. Dasselbe gilt für das Datenverzeichnis. bash, zsh und ksh lesen `$'...'`; nicht jede Shell tut das, dash etwa nicht.

**Die Antwort**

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

```json
{
  "ok": false,
  "code": "REFUSED",
  "action": "fix",
  "state": "Nothing was changed.",
  "result": null,
  "issues": [{ "code": "...", "path": "...", "message": "...", "hint": "...", "next": [{ "description": "...", "command": "..." }] }],
  "next": []
}
```

Jede Antwort hat diese sieben Schlüssel. `code` ist `OK` für einen Befehl, der liest, `PLANNED` für einen Probelauf, `APPLIED` für einen echten Lauf und `REFUSED` für eine Ablehnung. `action` sagt, wer als Nächstes handelt, und ist nach einem Erfolg `none`. `state` sagt in einem Satz, was der Aufruf geändert hat: die Dateien, die er geschrieben, und die Anfragen, die er gesendet hat, oder `Nothing was changed.`; nach einem echten Lauf, dessen `apply` lief, ohne dass eine Datei geschrieben oder eine Anfrage gesendet wurde, sagt es, dass nicht bekannt ist, was er neben Dateien und Anfragen geändert hat. Eine Ablehnung hat `result: null` und ihre Probleme in `issues`; ein Erfolg hat `issues: []`. Der echte Lauf eines Effekts antwortet mit allem, was sein Probelauf geantwortet hat, und dazu mit dem, was `apply` zurückgegeben hat. Der `path` eines Problems ist ein Feld oder eine Stelle darunter, mit Punkten geschrieben, etwa `people.2.name`, oder der Name eines Roots. Ein Problem aus `.issue(message)` hat keinen `path`, und das `next` eines Problems ist `[]`, wo kein Schritt hilft. Exit-Codes: 0 Erfolg, 1 eine Ablehnung der Aktion `fix`, `ask` oder `retry`, 2 die Aktion `bug`. adx prüft das Ergebnis jedes Handlers gegen sein Schema, bevor es antwortet; ein Ergebnis außerhalb davon ist ein `DECLARATION`-Bug, Exit-Code 2.

**Dateien**

- Eine neue Datei bekommt den Modus `0600`, und ein Verzeichnis, das adx anlegt, bekommt `0700`. Eine ersetzte oder geänderte Datei behält ihren Modus. So behält eine Person, die eine Datei für eine Gruppe geöffnet hat, diese Wahl. Unter Windows werden die Modi nicht angewendet.
- Eine Datei, die andere lesen müssen, nennt ihren eigenen Modus. Der gilt dann auch bei einem Ersetzen:

```ts
return files.write(file, names, { mode: 0o644 });
```

- Ein `files.write`, dessen Bytes der vorhandenen Datei gleichen, schreibt nichts und antwortet `replaces: false` und `unchanged: true`. Ebenso ein `files.update`, dessen Funktion den Text antwortet, den die Datei enthält.
- Ein Schreiben, das nichts schreibt, setzt auch keinen Modus, auch wenn sein `mode` vom Modus der Datei abweicht.
- adx folgt keinem Link unterhalb des Verzeichnisses eines Roots. Jeder Teil eines Pfads wird genommen, wie er steht: Ein Verzeichnis auf dem Weg muss ein Verzeichnis sein, und ein Link, eine Datei oder eine Spezialdatei dort ist `NOT_A_DIRECTORY`, auch ein Link, der zu einem Verzeichnis im Root oder ins Leere führt. Ein Link am Ziel eines `files.write` zählt als Datei, die es gibt, auch einer, der ins Leere oder aus dem Root hinausführt: Ohne `--replace` ist er `ALREADY_EXISTS`, und mit `--replace` ersetzt das Schreiben den Link selbst, nie die Datei, zu der er führt. Ein Lesen und `files.update` lehnen einen Link, ein Verzeichnis oder eine Spezialdatei (eine Pipe, einen Socket, ein Gerät) mit `NOT_A_FILE` ab. Das Verzeichnis des Roots selbst findet adx über seinen echten Ort, der Root darf also ein Link sein.
- `root.list(dir, suffix, { at, label })` nennt jeden Eintrag des Verzeichnisses, dessen Name auf das Suffix endet, was er auch ist: eine Datei, ein Verzeichnis, ein Link, eine Spezialdatei. Das Lesen eines Eintrags, der keine reguläre Datei ist, wird mit `NOT_A_FILE` abgelehnt. So fällt ein kaputter Eintrag nie ohne ein Wort weg. `at` und `label` sind die von `root.file`, für jeden Eintrag: Eine Liste, nach der ein Feld fragt, etwa die Profile von `--profile`, sagt `{ at: 'profile', label: 'profile' }`, eine Liste ohne Feld lässt `at` weg, `{ label: 'friend' }`, und ihre Einträge stehen am Root. Ein fehlendes Verzeichnis ist eine leere Liste, außer in einem Root an einem festen Pfad, wo es von der Aktion `bug` abgelehnt wird; eine Datei, ein Link oder eine Spezialdatei an der Stelle des Verzeichnisses oder auf seinem Weg ist `NOT_A_DIRECTORY` am Root, denn kein Feld nennt das Verzeichnis einer Liste, und ebenso ein Fehler des Systems an diesem Verzeichnis. Eine Ablehnung des Roots selbst steht ebenfalls am Root, was ihn auch nutzt, eine Datei, eine Liste oder ein Pfadfeld, und am Start eines Aufrufs: ein Verzeichnis des Roots, das kein Verzeichnis ist, `NOT_A_DIRECTORY`, ein Verzeichnis, das der Aufruf nicht findet, etwa eine Markierung, die nirgends liegt, `ROOT_NOT_FOUND` ohne Verzeichnis in der Meldung, und ein Fehler des Systems am Verzeichnis des Roots oder auf dem Weg zu ihm, `SYSTEM_REFUSED`. Ein anderer Wert eines Feldes hilft dort nicht, darum hängt keine Liste eines Feldes daran.
- Ein echter Lauf, in dem jede Datei unverändert bleibt, antwortet trotzdem `code: APPLIED` und `state: Nothing was changed.`, weil die Dateien danach im gewünschten Zustand sind. `unchanged` steht pro Datei, `code` für den ganzen Aufruf.
- `files.write` und `files.update` antworten `{ file, bytes, replaces }`. Ersetzt die Datei eine andere, fügt adx `changes` hinzu:

```console
$ hello friends edit --name ada --lang en --dry-run | jq -c '.result.changes'
{"added":[],"changed":["lang"],"removed":[],"more":0}
```

- Sind der alte und der neue Inhalt beide JSON, halten die Listen JSON-Pfade, etwa `langs.0`. Bei anderem Inhalt halten sie die hinzugefügten und die entfernten Zeilen.
- Ein Link, den ein Schreiben ersetzt, enthält keinen Text, den adx liest. Er ändert sich also als Ganzes: Sein Name steht in `changed`.
- Jede Liste hält höchstens 20 Einträge. `more` zählt, was diese Grenze weggelassen hat.
- Ein Plan, der es in den Worten des Tools sagen kann, gibt sein eigenes `changes` zurück, und adx behält dieses:

```ts
plan: {
  output: Written,
  run: async ({ name, lang }, { files }) => {
    const written = await files.update(friendFile(name), LIMIT, old =>
      JSON.stringify({ ...JSON.parse(old), lang }),
    );
    const changes = { added: [], changed: ['language'], removed: [], more: 0 };
    return { ...written, changes };
  },
},
```

**Die eigenen Codes von adx**

`tool schema` gibt diese Liste in jedem Tool aus, jeden Code mit Aktion und Hinweis, und danach jeden Code, den das Tool mit `code()` anlegt, ausgelöst oder nicht.

- `fix`: `UNKNOWN_COMMAND`, `OPTION_BEFORE_COMMAND`, `UNKNOWN_OPTION`, `UNEXPECTED_ARGUMENT`, `UNEXPECTED_VALUE`, `REPEATED_OPTION`, `MISSING_VALUE`, `MISSING_INPUT`, `INVALID_JSON`, `INPUT_TOO_LARGE`, `INVALID_INPUT`, `NOT_IN_LIST`, `PATH_OUTSIDE`, `FILE_NOT_FOUND`, `NOT_A_FILE`, `NOT_A_DIRECTORY`, `ALREADY_EXISTS`, `PATH_REFUSED`, `URL_NOT_ALLOWED`
- `ask`: `ROOT_NOT_FOUND`, `ENV_MISSING`, `SYSTEM_REFUSED`, `ACCESS_REFUSED`, `SERVER_REFUSED`, `NEWER_VERSION`, `STORED_INVALID`
- `retry`: `NETWORK_FAILED`, `SERVER_BUSY`
- `bug`: `DECLARATION`, `INTERNAL_ERROR`

`adxcheck` fügt einen eigenen Code hinzu: `RULE_NOT_MET`, Aktion `fix`, für eine nicht erfüllte Regel.

`INVALID_INPUT` deckt jedes Problem mit der Form der Eingabe ab. Sein `path` unterscheidet sie. Ein Handler löst es mit `check` aus. `MISSING_VALUE` steht an einem Feld, dessen Option ohne Wert kam und das keine Liste zum Ausgeben hat, und an jedem Feld, das eine Liste zuerst braucht. `DECLARATION` heißt, dass der Aufbau des Tools selbst falsch ist, auf eine Weise, die der Compiler nicht sehen kann, etwa ein `id()`-Feld ohne Quelle, ein Beispiel, das ein `.regex()` nicht erfüllt, oder ein Schritt zu einem Befehl, den kein Tool listet. adx prüft den Aufbau bei jedem Start. Du siehst es also beim ersten Lauf. Ein Schritt aus `start`, `next`, `after` oder einem Issue entsteht erst während eines Aufrufs, also prüft adx ihn, wenn dieser Aufruf ihn schreibt.

**Fehler, die du nicht zugeordnet hast**

- Keine Verbindung, ein Zeitlimit oder der Status 408, 429, 502, 503 oder 504: `NETWORK_FAILED` oder `SERVER_BUSY`, Aktion `retry`.
- Der Status 401 oder 403, oder die Token-Variable ist nicht gesetzt: `ACCESS_REFUSED` oder `ENV_MISSING`, Aktion `ask`.
- Jeder andere Status außerhalb von 2xx, oder eine Serverantwort, die ihr Schema nicht erfüllt: `SERVER_REFUSED`, Aktion `ask`.
- Ein Systemfehler auf einem Pfad, etwa eine volle Platte: `SYSTEM_REFUSED`, Aktion `ask`. An einem Pfad, den der Aufrufer gewählt hat, einem Pfadfeld oder einem Verzeichnis unter einem `dir`, ist ein fehlendes Recht (`EACCES`, `EPERM`), ein fehlendes Verzeichnis (`ENOENT`, `ENOTDIR`) oder ein Dateisystem, das nur gelesen werden kann (`EROFS`), `PATH_REFUSED`, Aktion `fix`, denn ein anderer Pfad kann helfen; die Liste ist die von POSIX. Seine Meldung nennt den Pfad relativ zu seinem Root, und einer am Verzeichnis des Roots oder darüber steht am Root.
- Ein `RefusalError` aus `@honeyglass/utils`, der nicht von adx stammt: `INTERNAL_ERROR`, mit der Art, die er trägt, als Aktion, seinem reason als Meldung und seinem next als Hinweis.
- Jeder andere geworfene Fehler: `INTERNAL_ERROR`, Aktion `bug`.
- Ein Fehler, auf den kein Aufruf wartet, etwa ein Timer, der wirft, oder ein Promise, das abgelehnt wird, während niemand darauf wartet (auch eines, auf das zu spät gewartet wird): `INTERNAL_ERROR`, Aktion `bug`, Exit 2. Vor der Antwort ist er die Antwort; danach geht er nur nach stderr, sodass stdout ein JSON-Dokument bleibt. Der erste solche Fehler beendet das Programm.

Ein Lesen wird bis zu 3-mal erneut versucht, bevor es abgelehnt wird, mit wachsender Pause, bei einem Netzwerkfehler, einem 429 oder einem 503. Ein Senden versucht adx nie erneut: Der Agent bekommt die Aktion `retry` und den `verify`-Schritt. Jede Ablehnung behält den Fehler, der zu ihr geführt hat, als ihre `cause`, außer bei einem Fehler des Systems an einem Pfad eines Roots: Ein Handler bekommt keinen Pfad eines Roots, also ist diese `cause` ein Fehler, den adx aus dem Problem baut, etwa "lstat of locked/b.txt failed with EACCES", mit `syscall` und `code` des Systemfehlers. adx behält den Systemfehler ganz an einer Stelle, die kein Handler erreicht, und zeigt ihn in der Antwort eines Bugs. Eine Startprüfung eines Roots, etwa die Suche nach einer Markierung, behält ihren Systemfehler ebenso, hinter einer `cause`, die kein Verzeichnis nennt.

Die Meldung einer abgelehnten Anfrage nennt die Anfrage, den Status oder den Fehler und die Sekunden ihres letzten Versuchs. Ein 2xx, das adx nicht lesen kann, etwa eine HTML-Seite oder eine Serverantwort, die ihr Schema nicht nimmt, wird ebenso abgelehnt. Nach diesen festen Teilen folgt, was der Server geantwortet hat, in Anführungszeichen: seine letzten 20 Zeilen und höchstens 2.000 Zeichen, mit einem Hinweis, wenn gekürzt wurde, etwa "in the last 20 of 340 lines". Das Token des Remotes ist als `***` gestrichen, so wie es geschrieben ist; ein Server, der es in anderer Form zurückgibt, etwa für JSON maskiert, behält es. Jedes Problem des Schemas steht nach den Sekunden ganz in Anführungszeichen, da es Schlüssel des Servers nennt, und ein Zeichen, das sich nicht zeigt, steht als seine Bytes in `$'...'`, sodass die Meldung auf einer Zeile bleibt: `GET /tickets/CW-132: the server responded 500 after 0.4 seconds and said 'database down'`. Was der Server geantwortet hat, steht nur in der Meldung. Der Hinweis eines Codes bleibt für jedes seiner Probleme derselbe.

adx behandelt jeden dieser Fehler intern, dort, wo er entsteht. Ein Handler schreibt darum kein `try` für das, was durch adx läuft: `api.get` antwortet mit einem Wert, `files.update` übergibt den Text, und ein Fehlschlag beendet den Aufruf mit der Ablehnung von adx.

Einen Status eines Sendens, den dein Befehl erwartet, ordnest du mit `on` zu, wie bei `get`. `ticket close` des Trackers erwartet einen 409, solange jemand anderes am Ticket arbeitet, und lehnt mit seinem Code `STILL_OPEN` ab:

```ts
const ticket = await act.send('the closed ticket', request, Ticket, {
  on: { 409: undefined },
});
return ticket === undefined ? refuse(stillOpen.issue(`${id} is still open`)) : { ticket };
```

Ein Status, den `on` nennt, wird mit seinem Wert beantwortet, und kein Code der Liste oben steht für ihn. In `state` zählt die Anfrage als das Ergebnis, das ihr Status ist: ein 2xx als beantwortet, ein Status außerhalb von 2xx als abgelehnt. Jeder andere Status des Sendens wird abgelehnt, wie die Liste sagt.

Auch dein eigener Code kann auf eine Art scheitern, die du erwartest: eine Datei, die du selbst liest, ein Parser, der wirft. Nimm einen solchen Fehler als Wert, mit `$try` für ein Promise und `trySync$` für einen synchronen Aufruf, der werfen kann. Beide sind Importe aus `@honeyglass/utils/ts`. Prüfe den Fehler in der nächsten Zeile, antworte mit `refuse` und wirf weiter, was du nicht erwartet hast.

- Schreibe keinen nativen `try`-Block und kein `.catch`.
- Lege kein `$try` um einen Bug, etwa einen Tippfehler in deinem eigenen Code. Lass ihn fliegen.
- adx fängt einen Bug einmal, in `main()`, und antwortet mit `INTERNAL_ERROR`, Aktion `bug`, und Exit-Code 2.

## 7. FAQ

**Wie funktioniert die Typsicherheit?**
Die Typen jedes Befehls kommen aus seinem Zod-Schema. `run`, `plan.run` und `apply.run` bekommen `z.output` des Schemas: Standardwerte eingesetzt, Pfade in `Dir` oder `File` umgewandelt. `example`, `step()` und `invoke()` nehmen `z.input`: was ein Aufrufer schreibt. Ein Feld mit Standardwert darf also fehlen, und ein Pfad ist ein String. Jede Stelle, die ein Feld nennt, nimmt `keyof` dieses Typs. Ein Tippfehler ist also ein Compilerfehler. Werte kann der Compiler nicht sehen: ein `id()`-Feld ohne Quelle, ein Beispiel, das ein `.regex()` nicht erfüllt, oder eine Route in einem Mock-Server. Die ersten beiden prüft adx beim Start. Die dritte findet das Testkit.

**Darf ich auf stdout schreiben?**
Nein. Gib einen Wert zurück und lass adx ihn schreiben. Ergänze `text` für den Text des Ergebnisses am Terminal. Fortschritt und Logs gehen auf stderr, zum Beispiel mit `console.error`. Während ein Aufruf läuft, schickt adx jedes andere Schreiben auf stdout nach stderr, auch ein vergessenes `console.log`, also hält stdout eine Antwort. `conformance` mit dem Tool selbst lässt es trotzdem fehlschlagen, weil es im Prozess eines Tests in der Antwort landet.

**Was, wenn mein Effekt weder eine Datei noch eine HTTP-Anfrage ist?**
Führe ihn in `apply` aus, damit ein Probelauf ihn überspringt, und gib dem Befehl einen `apply.verify`-Schritt. Scheitert er, wirf `failed(state, cause)` mit einem Satz, der sagt, was der Aufruf hinterlassen hat, etwa `failed('The migration ran up to step 3.', error)`. adx ordnet den Fehler einer Aktion zu, wie bei jedem Fehler, den du nicht zugeordnet hast. Für Dateien und Anfragen schreibt adx diesen Satz für dich.

**Warum nutzt `api` nicht einfach `fetch`?**
Weil `api` vier Dinge tut, die `fetch` nicht tut. Es prüft jede Serverantwort gegen ein Schema. Es ordnet einem Status eine Aktion zu. Es sendet nur über `act.send` in `apply`, also kann ein Probelauf nicht senden. Und das Testkit kann den Server durch einen Mock ersetzen. Wiederholungen laufen darin, auf RxJS, und jede Anfrage hat ihr Zeitlimit. Dein Code sieht davon nichts: `api.get` antwortet mit einem Promise.

**Kann ich meinen eigenen HTTP-Client oder ein SDK eines Anbieters nutzen?**
Ja, aber adx kann nicht hindurchsehen. Das Senden gehört dann in `apply` mit `failed`, die Antworten brauchen dein eigenes Zod-Schema, und das Testkit kann sie in einem Probelauf nicht zählen. `remote` spricht JSON über HTTP. Für diesen Fall ist es der kürzere Weg.

**Braucht mein Tool einen Agent-Skill?**
Nein. Das Tool läuft und besteht seine Tests ohne. Schreib einen Skill, wenn der Agent mehr wissen muss als Schritte: wann man das Tool nutzt, den Ablauf einer Aufgabe, wann man anhält und die Person fragt. Nenne ihn mit `skill`, und die Startantwort und `schema` zeigen seinen Namen.

**Braucht adx einen bestimmten Verzeichnisaufbau?**
Nein. adx liest keinen Verzeichnisnamen, keinen Dateinamen und keine Reihenfolge von Importen. Ein Befehl ist ein Wert, und die Tabelle des Tools nimmt ihn, wo immer er liegt. Ein kleines Tool ist eine Datei, wie `hello`. Ein größeres lässt sich nach Features schneiden, wie der [Tracker](#eine-remote-api-einbinden): `bin/` für den Einstieg, `cli/` für das Tool, ein Verzeichnis pro Feature und `core/` für das, was Features teilen. Eine Regel, welches Verzeichnis welches importieren darf, ist deine eigene. adx kennt und prüft sie nicht.

**Wie wird ein Tool ausgeliefert und gestartet?**
In seinem eigenen Repository führt Node die `.ts`-Datei aus, wie sie ist. Ergänze `#!/usr/bin/env node` als erste Zeile der Datei, die `main()` aufruft, führe `chmod +x bin/tracker.ts` aus und verlinke die Datei in deinen Pfad. Oder nenne sie unter `bin` in der `package.json` und führe `pnpm link --global` aus. Für npm kompilierst du zuerst nach JavaScript (`tsc` mit `rewriteRelativeImportExtensions` und einem `outDir`): Node entfernt keine Typen aus Dateien in `node_modules`, eine veröffentlichte `.ts`-Datei läuft also nicht. In beiden Fällen braucht die Maschine Node 24.2 oder neuer.

## 8. Bekannte Grenzen

- **Eine gespeicherte Datei lässt sich über adx nicht löschen.** Ein `files.remove` gibt es noch nicht. Ein Befehl, der löscht, muss in `apply` selbst `fs` von Node aufrufen und `failed` mit einem eigenen Satz werfen. Ein solches Löschen hat keine Prüfung in `plan`, und es gehört nicht zu "alle oder keine" mit anderen Dateien.
- **Parallele Schreibvorgänge sind nicht abgedeckt.** Zwei Aufrufe, die dieselbe Datei im selben Moment schreiben, werden nicht abgestimmt. Der spätere Schreibvorgang gewinnt, und `files.update` kann eine Änderung verlieren, die zwischen seinem Lesen und seinem Schreiben geschieht.
- **Ein hartes Beenden lässt einen Lauf zurück.** adx entfernt das Verzeichnis eines Laufs auf jedem Weg hinaus, den es sehen kann, auch bei einer Unterbrechung. Wird das Tool selbst hart beendet, mit SIGKILL oder durch einen Stromausfall, oder durch ein anderes Signal als SIGINT, SIGTERM und SIGHUP beendet, etwa SIGQUIT (Strg-\\), bleiben drei Dinge: das Verzeichnis `adx-run-…` im Temp-Verzeichnis des Systems; das Programm, das eine eigene Prozessgruppe führt und bis zu seinem eigenen Ende läuft, weil niemand mehr da ist, der es anhält; und was dieses Programm außerhalb seines Verzeichnisses hält, bei LibreOffice ein Socket in `/tmp`. Das Zeitlimit des Test-Kits beendet das Tool, das es ausführt, nicht ein echtes Programm, das dieses Tool gestartet hat.
- **Ein Kind, das die Prozessgruppe des Programms verlässt, läuft weiter.** adx hält ein Programm zusammen mit seiner Prozessgruppe an, nach `timeout` und wenn das Programm endet, und der Lauf endet dann. Ein Kind, das diese Gruppe verlassen hat, etwa ein Daemon, den das Programm gestartet hat, wird nicht angehalten: Es läuft weiter, und was es danach schreibt, wird nicht gelesen. Was es in das Verzeichnis des Laufs schreibt, während adx das Verzeichnis entfernt, hält das Verzeichnis, und der Lauf antwortet `SYSTEM_REFUSED`.
- **Ein Datei-Flag hält das Verzeichnis eines Laufs.** adx entfernt das Verzeichnis, welche Rechte das Programm den Verzeichnissen darin auch gegeben hat. Ein Flag, das das System selbst beachtet, etwa `chflags uchg` auf einer Datei, ist kein Recht: Das Verzeichnis bleibt, und der Lauf antwortet `SYSTEM_REFUSED`. Dasselbe gilt für ein Verzeichnis, das das Programm tiefer sperrt als der längste Pfad, den das System annimmt, denn adx erreicht ein Verzeichnis über seinen Pfad.
- **Ein Tool, das den Listener von adx entfernt, verliert das Aufräumen.** Solange ein Lauf läuft, hält adx seinen Listener für eine Unterbrechung vor jedem Listener deines Tools. Ein Tool, das ihn selbst entfernt, etwa mit `process.removeAllListeners('SIGINT')`, hinterlässt bei einer Unterbrechung, was ein hartes Beenden hinterlässt.
- **adx kann ein Programm nicht einsperren.** `run` gibt einem Programm ein frisches Verzeichnis und eine geschlossene Umgebung, keine Sandbox. Das Programm liest und schreibt, wo der Benutzer es darf, und erreicht das Netz. In ein Verzeichnis, das ein Lauf verlinkt, kann durch den Link geschrieben werden, was immer `readOnly` sagt: Das Wort gehört adx, nicht dem System.
- **Ein Programm kann sagen, wo es lief.** adx gibt einem Handler keinen Pfad des Verzeichnisses eines Laufs und streicht seinen Pfad aus jeder Meldung. Eine Datei, die das Programm schreibt, kann ihn trotzdem enthalten, etwa ein Protokoll, das es als `target` hinterlässt; das Verzeichnis ist dann schon weg. Ein Programm, das den Pfad in anderer Form schreibt, maskiert oder in anderer Schreibung, behält ihn auch in einer Meldung, so wie ein Geheimnis in anderer Form stehen bleibt.
- **Eine lange Ausgabe wird von ihrem Ende her gezählt.** adx behält das letzte Mebibyte jeder Ausgabe eines Programms. Der Vermerk eines gekürzten Texts, etwa "the last 20 of 340 lines", zählt die Zeilen dieses Endes.
- **Ein Handler kann an adx vorbeigehen.** Ein Handler, der selbst `node:fs` oder `fetch` aufruft, kann eine halbe Datei schreiben oder in einem Probelauf senden. adx schützt nur, was durch `files` und einen Remote geht.
- **Ein öffentlicher Remote hat in einem Programm keinen Mock.** Ein Mock davon antwortet im Prozess des Tests, in `run`, `invoke` und `conformance` eines Tool-Werts. Ein Tool, das das Kit als Programm startet, liest jede URL aus dem Feld, also kann das Kit es nicht auf einen Mock lenken, und lehnt einen solchen Mock mit `URL_NOT_ALLOWED` ab.
- **Ein Hardlink wird gelesen wie jede Datei.** adx findet das Verzeichnis eines Roots über seinen echten Pfad und folgt keinem symbolischen Link darunter, sieht aber keinen Hardlink. Ein Hardlink in einem Root auf eine Datei außerhalb wird gelesen, von jedem Lesen seines `File`, von `files.update` und von einem `files.write` darauf: Das Schreiben vergleicht seine Bytes mit der anderen Datei, seine `changes` zeigen die Pfade oder Zeilen der anderen Datei, und ohne eigenen `mode` bekommt die neue Datei den Modus der anderen Datei. Ein Schreiben ersetzt den Link und lässt die andere Datei, wie sie ist.
- **Ein Wert kann das Bild der Textform ändern.** Am Terminal maskiert adx jedes Steuerzeichen außer dem Zeilenumbruch und dem Tab. Ein Zeilenumbruch in einem Wert oder einer Meldung kann den Text wie einen eigenen Block aussehen lassen, etwa `next:`, und Zeichen, die die Richtung einer Zeile umkehren, gehen unmaskiert durch. Die JSON-Antwort ist nicht betroffen. Ein Befehl, den adx nennt, und die zitierte Serverantwort sind auch nicht betroffen: Sie schreiben ein solches Zeichen als seine Bytes.
- **Manche Zeichen gehen noch durch, wie sie sind.** U+2800 BRAILLE PATTERN BLANK ist ein Symbol, das sich als Leerraum zeigt, und U+16FE4 KHITAN SMALL SCRIPT FILLER ein kombinierendes Zeichen, das sich als nichts zeigt. Keine Eigenschaft schließt sie aus, ohne Buchstaben oder Vokalzeichen auszuschließen, also schreibt ein Befehl, den adx nennt, sie als sie selbst, und ein Wert mit einem davon kann wie ein anderer aussehen. NUL hat keine Form: Kein Argument kann es halten, also kann ein Wert mit NUL, den nur `--input` geben kann, in keinem Befehl stehen, der läuft. Ein kombinierendes Zeichen am Anfang eines Werts oder nach einem maskiert geschriebenen Zeichen liegt auf dem Anführungszeichen oder der Maskierung davor, wie in `'́a'` (U+0301 vor einem a). Verbinder und Auswahlzeichen einer Schrift, etwa U+2D7F TIFINAGH CONSONANT JOINER, ändern, wie die nächste oder die vorige Glyphe gezeichnet wird, und gestapelte kombinierende Zeichen stehen auf einer Zelle; keines davon verbirgt Text oder stellt ihn um. Außerhalb eines genannten Befehls und der zitierten Serverantwort, etwa in einem Wert oder einer Meldung am Terminal, geht ein Zeichen, das sich nicht zeigt, durch, wie der Eintrag darüber sagt.
- **Zwei Befehle, die einander nennen, brauchen einen Typ.** Nennt ein Befehl einen zweiten in `next` oder in `.next()`, und der zweite nennt den ersten, hält der Compiler mit "implicitly has type 'any'" an. `(): Step[] =>` an einer der beiden Funktionen behebt es, aber die Meldung sagt das nicht.
- **Zwei globale Eingaben in einem Tool lesen sich als fehlende Indexsignatur.** Ein Tool nimmt eine globale Eingabe, die, für die seine Befehle gemacht sind, und ein Befehl, der ohne eine gemacht ist, zählt als für eine leere gemacht. Eine Tabelle, die zwei mischt, auch in einer Gruppe, kompiliert nicht, aber der Compiler sagt `Index signature for type 'string' is missing in type 'Command<…>'`, und er kann auf einen Befehl jeder der beiden globalen Eingaben zeigen. Mach jeden Befehl des Tools mit demselben `global()`, oder jeden ohne.
- **Zwei Dateien, die einander beim Laden brauchen, scheitern an der Reihenfolge der Importe.** `detailOf(tickets)` und `keyOf(tickets)` lesen die Liste, wenn ihre Datei lädt. Importiert die Datei der Liste ihrerseits diese Datei, entscheidet die Datei, die zuerst lädt, ob es die Liste rechtzeitig gibt. Ein Befehl, der in einer Funktion genannt wird, etwa in `next`, `verify` oder `run`, wird erst gelesen, wenn die Funktion läuft. Die Liste braucht keinen Import ihres Detailbefehls: adx leitet diesen Schritt ab.
- **Ein `verify` nennt einen Befehl seines eigenen Verzeichnisses.** `after` verlegt ein `next` über Verzeichnisse hinweg an das Tool, und die Schritte eines Problems, in seinem `next`, auch. Das `verify` eines Effekts steht in `apply`, neben `apply.run`. Unter einer Regel, nach der Features einander nicht importieren, kann es keinen Befehl eines anderen Features nennen.
- **Der Compiler weiß nicht, was adx geprüft hat.** adx hat ein unbekanntes `lang` schon abgelehnt, aber `byCode(lang)` gibt weiter eine Sprache oder `undefined` zurück. Der Code braucht also einen Zweig allein für den Compiler.
- **Zwei Eingabetypen sind auseinanderzuhalten.** `example: { dir: '.' }` ist ein String, während `run` ein `Dir` bekommt. Ein Feld mit Standardwert ist in `example` optional und in `run` vorhanden.
- **Die Typen übersehen einen falschen Root in einem Seed aus einer Variablen.** `seed: { hoem: 'tests/seed' }` kompiliert nicht, und eine Variable, die keinen Root des Tools nennt, auch nicht. Eine Variable, die einen Root und einen falschen nennt, etwa `const seed = { home: 'a', hoem: 'b' }`, geht durch den Compiler; das Testkit lehnt sie beim Start des Tests ab, als `INVALID_INPUT` an `seed.hoem`.
- **Der Seed von `invoke` nimmt in den Typen jeden Namen.** Ein Befehl kennt die Roots seines Tools nicht als Typ, also kompiliert `add.invoke(input, { seed: { hoem: 'a' } })`; seine Antwort lehnt den Namen ab, als `INVALID_INPUT` an `seed.hoem`.
- **Zwei Tools in einem Prozess teilen ihre Codes.** Jedes `code()` landet in einer Liste pro Prozess, und `schema` gibt sie ganz aus. Ein Test, der zwei Tools in einer Datei baut, sieht in jedem die Codes des anderen, und "Hints that run" kann einen Code des anderen Tools als nie ausgelöst nennen. Ein Codename, der mit zwei Aktionen oder Hinweisen angelegt ist oder wie einer von adx heißt, ist beim Start ein `DECLARATION`-Fehler, in jedem Tool des Prozesses. Ein Programm führt ein Tool aus, also ist seine Liste seine eigene.
- **Ein `after`, das kein Tool listet, kann unbemerkt bleiben.** adx sieht ein `after`, sobald seine Datei geladen ist, also wird ein `after` in einer Datei, die nichts importiert, nie angelegt, und nichts meldet es. adx erkennt das Tool, zu dem ein `after` gehört, an einem Befehl, den es nennt: einem, dem es folgt, oder bei einem Code einem, den einer seiner Schritte nennt. Ein `after` für einen Code, dessen Schritte keinen Befehl nennen, gehört zu keinem Tool, das adx erkennen kann, und wird nicht gemeldet. Der Start jedes Tools in einem Prozess liest jedes `after` für einen Code, das angelegt wurde, also lehnt eines, das wirft, mit keiner Liste antwortet oder einen Schritt hält, den nicht `command.step()`, `schema.step()` oder `step()` gemacht hat, jedes Tool des Prozesses ab.
- **Eine Quelle mit Namen und ohne `Source` meldet einen Tippfehler in `requires` weit weg.** Eine Quelle, die in `values` steht, und eine Quelle mit Namen und dem Typ `Source<...>` melden den Tippfehler an der Quelle. Eine Quelle mit Namen und einem eigenen Parametertyp meldet ihn an der `values`-Zeile, die die Quelle benutzt, in etwa zehn Zeilen und ohne Vorschlag. Eine Quelle mit Namen aus `requires(fields, source)` meldet einen Tippfehler in ihrer Liste ebenfalls an der `values`-Zeile, die sie benutzt, in einem Fehler, der mit dem Feld endet.
- **Manche Tatsachen zeigen sich erst beim Start, beim Aufruf oder in einem Test.** Ein `id()`-Feld ohne Quelle, ein Beispiel, das ein `.regex()` nicht erfüllt, ein Befehl ohne `example`, dessen Eingabe ein Pflichtfeld hat, das der Compiler nicht sieht, etwa eine Eingabe, die als bloßes `z.ZodObject` typisiert ist, oder eine mit einem berechneten Schlüssel (im Test), ein Root, der in `roots` fehlt, ein Root ohne `description`, ein Pfadfeld ohne `label`, eine Datei aus `root.file()` oder eine Liste aus `root.list()` ohne `label` oder mit einem `at`, das kein Feld und keinen Root nennt (beim Aufruf, der sie anlegt), ein `outFile` eines Roots, der nur liest, ein `readOnly`, das kein Boolean ist, ein fester Pfad eines Roots, der nicht absolut ist, oder eine URL, die keinen Pfad nennt, ein Schreiben in einen Root, der nur liest (beim Aufruf, der es vormerkt), eine Datenart, die in `stored` fehlt (beim Aufruf, der sie liest oder schreibt), ein Feld, das wie ein Root heißt, ein `after` für einen Code, dessen Schritt einen Befehl nennt, den kein Tool listet, ein Schritt aus `start`, `next` oder `after` zu einem Befehl, den kein Tool listet, oder zu einem Namen, den `schema` nicht kennt (beim Aufruf, der ihn schreibt), ein `plan.output` neben `apply`, das kein `z.object()` ist, aber ein Objekt antwortet, etwa eine Transformation oder eine Union von Objekten, ein `output`, `item`, `plan.output` oder `apply.output` mit einer Art, die adx nicht durchlaufen kann, etwa eine Map oder ein Set, ein Befehl, der in `commands` fehlt, und eine Mock-Route, die nicht zum Pfad in `api.get` passt.
- **Eine gespeicherte Datei, die an ihrer Datenart vorbei geschrieben wurde, hat keine Nummer.** Einer Datei, die mit `JSON.stringify` statt mit `Friend.stringify` geschrieben wurde, fehlt `"version"`, und das nächste Lesen hält sie für Version 1.
- **Eine boolesche Option setzt nur true.** Ein boolesches Feld mit dem Standardwert `true` wird nur über `--input` abgeschaltet.
- **Der Skill wird nicht gegen das Tool geprüft.** Das Testkit prüft, dass die Datei ein Skill ist. Es bemerkt keinen Befehl und keinen Code, den der Skill nennt und den das Tool nicht mehr hat.
- **Node prüft keine Typen.** `node hello.ts` führt Code mit Typfehlern aus. Die Sicherheit gilt nur dort, wo `tsc --noEmit` läuft: im Editor, in einem Pre-Commit-Hook und in CI.
- **Startzeit.** Node, eine `.ts`-Datei und Zod brauchen etwa 65 ms, bevor adx lädt. Ein Agent, der ein Tool in einer Aufgabe 40-mal aufruft, wartet allein dafür etwa 2,6 s.
- **Ausliefern braucht Node 24.2.** Es gibt keine einzelne Datei, die man auf eine Maschine kopiert, und ein Paket für npm muss zuerst kompiliert werden.
- **Unter Windows werden Dateimodi nicht angewendet.**
