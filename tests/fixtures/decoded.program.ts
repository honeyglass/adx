import process from 'node:process';
import { hello } from './tools.ts';

process.stdin.setEncoding('utf8');
await hello.main();
