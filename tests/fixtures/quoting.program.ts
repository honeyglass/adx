// The tool of exact.ts, as a program, naming the values of exact in other quotings of sh: the kit
// reads each line as the one call it is.
import { exactly } from './exact.ts';

await exactly([
  'hello exact --value "C:\\path\\x"',
  'hello exact --value C:\\\\path\\\\x',
  "hello exact --value 'C:\\path\\x'",
  "hello ex\\\nact --value 'a#b~c'",
  'hello exact --value "a#b~c"',
]).main();
