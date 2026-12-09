/** @returns each origin the variable names that has the form the kit serves at, in its order */
export declare const kitOrigins: (env: Readonly<Record<string, string | undefined>>) => string[];
/** @returns the start of the message of a run of a program that no mock stands for */
export declare const noProgramLead: (name: string) => string;
