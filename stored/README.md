# stored/

Stored kinds: the kinds of data a tool keeps in files, each with the number of its format.

A kind writes the number of its format into each file and reads an older format through the steps
up from it. The start of every call checks the formats of each kind the tool lists, and a file of a
newer format is refused. The test kit keeps a fingerprint of each format next to the tool's
package.json, so conformance finds a format that changed under its old number.

stored/ imports only `#core`.

## Example

```ts
const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));
```

The guide:
[stored data that changes its format](../docs/guide.md#stored-data-that-changes-its-format).
