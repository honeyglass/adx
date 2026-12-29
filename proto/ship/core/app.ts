// The app every command works on, and read, list and effect with that app typed into each handler.
import { z } from '@honeyglass/adx/zod';
import { global, id } from '@honeyglass/adx';
import { appValues } from './sources.ts';

export const app = global({
  input: z.object({ app: id().describe('the app key, such as shop-web') }),
  example: { app: 'shop-web' },
  values: { app: appValues },
});

export const { read, list, effect } = app;
