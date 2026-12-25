import type { Auth, Issue, Network, Remote } from '#core';
type Env = Readonly<Record<string, string | undefined>>;
type Query = Readonly<Record<string, string | number | undefined>>;
export type Given = {
    [Key in 'label' | 'url' | 'auth' | 'public' | 'redirects' | 'timeout' | 'bytes']?: unknown;
};
export type Server = {
    name: string;
    label: string;
    url: string;
    auth: Auth | undefined;
    public: boolean;
    timeout: number;
    bytes: number;
    redirects: number;
    given: Given;
};
export declare function envUrl(variable: string, fallback: string, hosts?: readonly string[]): string;
export declare function bearer(variable: string): Auth;
export declare function made(remote: Remote, name: string, given: Given): void;
export declare const serverOf: (remote: Remote) => Server | undefined;
export declare function variablesOf(remote: Remote): {
    variable: string;
    description: string;
}[];
export declare const nameOf: (remote: Remote) => string | undefined;
export declare function urlVariableOf(remote: Remote): string | undefined;
export declare function addressOf(server: Server, env: Env, network: Network, path: readonly (string | number)[], query: Query, kit: boolean): {
    url: string;
    rel: string;
};
export declare function tokenOf(server: Server, env: Env): string | undefined;
export declare function setupIssuesOf(remote: Remote, network: Network): Issue[];
export declare function ready(server: Server, env: Env, network: Network, kit: boolean): void;
export {};
