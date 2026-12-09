# list/

The pages of a list: one page cut out of an array, and the steps adx derives after a page.

A `list` command answers one page at a time. Its handler gets the cursor and size of the page the
call asks for; `paged` cuts that page out of an array the handler holds whole. After a page, adx
names the call for the following page and the command that shows one item, each only where it
helps.

list/ imports only `#core`.

## Example

```ts
const first = paged(['de', 'en', 'eo'], { cursor: '', size: 2 });
// { items: ['de', 'en'], nextCursor: '2', total: 3 }
```

The guide:
[a command that returns a long list](../docs/guide.md#a-command-that-returns-a-long-list).
