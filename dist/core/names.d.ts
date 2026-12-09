import { NAME_FORMS } from './limits.ts';
/** @returns a DECLARATION issue for a name without the form of its kind, else undefined */
export declare function nameIssue(kind: keyof typeof NAME_FORMS, name: string): import("./issue.ts").Issue<never> | undefined;
