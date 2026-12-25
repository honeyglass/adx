export type HttpResponse = {
    status: number;
    headers: object;
};
export declare function firstIn<Value>(error: unknown, pick: (link: object) => Value | undefined): (Value & ({} | null)) | undefined;
export declare const isHttpResponse: (link: object) => link is HttpResponse;
