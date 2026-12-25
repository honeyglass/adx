import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const lost = tool({
  name: 'lost',
  version: '0.1.0',
  description: 'loses errors',
  commands: {
    early: read({
      description: 'rejects before its answer',
      output: z.object({ done: z.boolean() }),
      run: async () => {
        void Promise.reject(new Error('lost before the answer'));
        await pause(50);
        return { done: true };
      },
    }),
    late: read({
      description: 'rejects after its answer',
      output: z.object({ done: z.boolean() }),
      run: () => {
        process.stdin.once('data', () => void Promise.reject(new Error('lost after the answer')));
        return { done: true };
      },
    }),
    thrown: read({
      description: 'throws after its answer',
      output: z.object({ done: z.boolean() }),
      run: () => {
        process.stdin.once('data', () => JSON.parse('{'));
        return { done: true };
      },
    }),
    open: read({
      description: 'rejects beside an open timer',
      output: z.object({ done: z.boolean() }),
      run: () => {
        setInterval(() => undefined, 1000);
        void Promise.reject(new Error('lost beside an open timer'));
        return { done: true };
      },
    }),
    repeated: read({
      description: 'rejects every 10 ms',
      output: z.object({ done: z.boolean() }),
      run: () => {
        setInterval(() => void Promise.reject(new Error('lost again')), 10);
        return { done: true };
      },
    }),
  },
});

await lost.main();
