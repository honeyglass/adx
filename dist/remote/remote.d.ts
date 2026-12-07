import type { Auth, Remote } from '../core/index.ts';
type Limits = {
    timeout?: number;
    bytes?: number;
};
type AtServer = {
    label: string;
    url: string;
    auth?: Auth;
    public?: never;
    redirects?: never;
} & Limits;
type Open = {
    label: string;
    public: true;
    redirects?: number;
    url?: never;
    auth?: never;
} & Limits;
export declare function remote(name: string, spec: AtServer): Remote<false>;
export declare function remote(name: string, spec: Open): Remote<true>;
export {};
