import type { Auth, Remote } from '../core/index.ts';
type Limits = {
    seconds?: number;
    bytes?: number;
};
type AtServer = {
    as: string;
    url: string;
    auth?: Auth;
} & Limits;
type Open = {
    as: string;
    public: true;
    redirects?: number;
} & Limits;
export declare function remote(name: string, at: AtServer): Remote<false>;
export declare function remote(name: string, at: Open): Remote<true>;
export {};
