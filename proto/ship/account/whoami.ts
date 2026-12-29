import { z } from '@honeyglass/adx/zod';
import { code } from '@honeyglass/adx';
import { read } from '../core/app.ts';
import { api } from '../core/server.ts';

const inactive = code('USER_INACTIVE', 'ask', 'Ask an admin to activate the account');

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
