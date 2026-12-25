import { NAME_FORMS } from './limits.ts';
export declare function nameIssue(kind: keyof typeof NAME_FORMS, name: string): import("./issue.ts").Issue<never> | undefined;
