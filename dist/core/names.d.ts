/** Each form, what its name is called, and the words that say the form. */
declare const FORMS: {
    readonly tool: {
        readonly form: RegExp;
        readonly called: "the tool name";
        readonly says: "name of lowercase letters, digits and -, of at most 64 characters";
    };
    readonly root: {
        readonly form: RegExp;
        readonly called: "the root";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly kind: {
        readonly form: RegExp;
        readonly called: "the stored kind";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly program: {
        readonly form: RegExp;
        readonly called: "the program";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly code: {
        readonly form: RegExp;
        readonly called: "the code";
        readonly says: "name of capital letters, digits and _, from a letter on";
    };
    readonly version: {
        readonly form: RegExp;
        readonly called: "the version";
        readonly says: "token of RFC 9110: letters, digits and !#$%&'*+-.^_`|~";
    };
    readonly variable: {
        readonly form: RegExp;
        readonly called: "the variable";
        readonly says: "name of letters, digits and _, not a digit first";
    };
};
/** @returns a DECLARATION issue for a name without the form of its kind, else undefined */
export declare function nameIssue(kind: keyof typeof FORMS, name: string): import("./issue.ts").Issue<never> | undefined;
export {};
