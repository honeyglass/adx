import type { Incoming } from '#core';
type Responder = (method: string, path: string, body: string) => Promise<Incoming>;
export declare function serve(responder: Responder): Promise<{
    url: string;
    close: () => void;
}>;
export {};
