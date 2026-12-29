# zod/

The door `@honeyglass/adx/zod`: what an author of a tool takes from Zod.

An author names adx alone and builds each schema with the `z` this door hands on. adx names Zod at
one exact version, so the schemas of a tool and the code of adx are of one copy. The code of adx
does not import this door: it takes Zod from `zod` itself.

## Example

```ts
import { z } from '@honeyglass/adx/zod';

const input = z.object({ name: z.string().describe('who to greet') });
```
