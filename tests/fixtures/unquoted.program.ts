import { exactly } from './exact.ts';

await exactly(['hello exact --value a|b']).main();
