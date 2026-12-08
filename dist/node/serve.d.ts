import type { Incoming } from '../core/index.ts';
type Responder = (method: string, path: string, body: string) => Promise<Incoming>;
/** @returns the URL of the server, such as http://127.0.0.1:53211, and its close */
export declare function serve(responder: Responder): Promise<{
    url: string;
    close: () => void;
}>;
export {};
