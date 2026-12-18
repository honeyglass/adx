export type HttpResponse = {
    status: number;
    headers: object;
};
/**
 * @param error - any thrown value
 * @param pick - an answer for one error of the chain, or undefined to go on to its cause
 * @returns the first answer, or undefined when no error of the chain gives one
 */
export declare function firstIn<Value>(error: unknown, pick: (link: object) => Value | undefined): (Value & ({} | null)) | undefined;
export declare const isHttpResponse: (link: object) => link is HttpResponse;
