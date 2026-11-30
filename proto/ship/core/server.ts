// The server every feature talks to.
import { bearer, envUrl, remote } from '@honeyglass/adx';

export const api = remote('ship', {
  as: 'the ship server',
  url: envUrl('SHIP_URL', 'https://ship.example.com/api'),
  auth: bearer('SHIP_TOKEN'),
});
