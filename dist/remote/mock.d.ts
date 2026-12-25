import type { Incoming, Remote, RemoteMock } from '#core';
export type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
export interface Reply {
    readonly status: number;
}
type Headers = Readonly<Record<string, string>>;
export declare function reply(status: number, body?: Json, headers?: Headers): Reply;
export declare function mock(remote: Remote<false>, routes: Record<string, Json | Reply>): RemoteMock;
export declare function mock(remote: Remote<true>, routes: Record<string, string | Uint8Array | Reply>): RemoteMock;
export declare function routed(remote: Remote, routes: unknown): RemoteMock;
export declare function heard(made: RemoteMock, hear: (route: string) => void): RemoteMock;
export declare function mockResponse(made: RemoteMock, method: string, rel: string): Promise<Incoming>;
export {};
