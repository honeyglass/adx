# cli/

The program adxcheck, which package.json names under `bin`: from Node's arguments to what it writes
and its exit code.

`main` reads its arguments and the terminal through `node/`, runs the test kit's `adxcheck`, and
writes what it answers. On SIGINT or SIGTERM it ends the programs it checks and removes their
scratch directories first. Only `bin/adxcheck.ts` imports cli/, so the process of a test never
hands its signals to adxcheck.

cli/ combines features: it imports `#kit` and `#node`.

## Example

```ts
import { main } from '#cli';

await main();
```

This is `bin/adxcheck.ts`, which the author of a tool runs as
`pnpm exec adxcheck report --env TRACKER_TOKEN=test-token -- node bin/tracker.ts`.
