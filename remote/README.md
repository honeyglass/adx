# remote/

Remotes: the servers a tool talks to, the requests of `apply`, and the mocks of a test.

A remote is one server a tool talks to in JSON over HTTP, or the open web it reads from. Its URL and
its token can come from variables, and `address.ts` is the one place a request is let out. A read is
tried again after a pause; every response is checked against its schema. In a test, a mock server
answers from a table of routes.

remote/ imports only `#core`; RxJS enters through `exchange.rxjs.ts`. The network is reached
through the port in core/, which `node/` fills.

## Example

```ts
const web = remote('web', {
  label: 'the web',
  public: true,
  redirects: 3,
  timeout: 20_000,
  bytes: 65_536,
});
```

The guide: [wrapping a remote API](../docs/guide.md#wrapping-a-remote-api).
