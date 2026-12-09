#!/usr/bin/env node
/**
 * The program adxcheck, which package.json names under `bin`.
 *
 * @example pnpm exec adxcheck report --env TRACKER_TOKEN=test-token -- node bin/tracker.ts
 */
import { main } from '#cli';

await main();
