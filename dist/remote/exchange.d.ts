import type { Act, Checked, On, Remote, Request, Schema } from '#core';
type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
type Parts = {
    remote: Remote;
    path: Path;
    body: unknown;
};
export declare function request(method: Request['method'], parts: Parts): Request;
export declare function read<ResponseSchema extends Schema, Statuses extends On>(remote: Remote, path: Path, schema: ResponseSchema, options: {
    query?: Query;
    on?: Statuses;
}): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;
export declare const act: Act;
export declare function fetched(remote: Remote, url: unknown, responseType: unknown, options: unknown): Promise<Uint8Array | string>;
export {};
