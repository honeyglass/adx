# utils/

The door `@honeyglass/adx/utils`: what an author of a tool takes from `@honeyglass/utils`.

An author names adx alone and throws the `RefusalError` this door hands on. adx tells a refusal from
a bug by the class of the error, and the class from here is the one adx knows. The code of adx
does not import this door: it takes utils from `@honeyglass/utils/ts` itself.

## Example

```ts
import { RefusalError } from '@honeyglass/adx/utils';

throw new RefusalError({ kind: 'retry', step: 'greet', reason: 'busy', next: 'call again' });
```
