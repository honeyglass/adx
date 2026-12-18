// The tool of exact.ts, as a program, naming a value of exact left unquoted: the shell reads its |
// as a pipe, so the line is no plain call, which the kit refuses.
import { exactly } from './exact.ts';

await exactly(['hello exact --value a|b']).main();
