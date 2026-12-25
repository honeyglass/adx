import { exactly } from './exact.ts';

await exactly([
  'hello exact --value "C:\\path\\x"',
  'hello exact --value C:\\\\path\\\\x',
  "hello exact --value 'C:\\path\\x'",
  "hello ex\\\nact --value 'a#b~c'",
  'hello exact --value "a#b~c"',
]).main();
