import { z } from 'zod';
import { effect, envUrl, read, remote, tool } from '@honeyglass/adx';

export const desk = remote('desk', {
  label: 'the desk',
  url: envUrl('DESK_URL', 'https://desk.example.com'),
});

export const shown = read({
  description: 'shows what the desk holds',
  output: z.object({}),
  run: () => ({}),
});

export const ask = effect({
  description: 'asks the desk about a program',
  replace: false,
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
  apply: {
    output: z.object({ answer: z.unknown() }),
    run: async (_, { act }) => ({
      answer: await act.send(
        'the question',
        desk.post(['adx-kit', 'program', 'converter'], {}),
        z.unknown(),
      ),
    }),
    verify: () => shown.step({}),
  },
});

export const routing = tool({
  name: 'routing',
  version: '0.1.0',
  description: 'asks a remote',
  remotes: [desk],
  commands: { ask, shown },
});
