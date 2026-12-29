// One ticket, as the server's response holds it. Five commands read it, so it has a file.
import { z } from '@honeyglass/adx/zod';
import { id, multiline } from '@honeyglass/adx';

export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});
