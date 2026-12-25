import { randomUUID } from 'node:crypto';

export const nonce = () => randomUUID();
