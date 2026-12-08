import type { Issue, Path, Remote, RemoteFile } from '../core/index.ts';
export declare class RemoteHandle implements RemoteFile {
    #private;
    readonly typed: string;
    constructor(remote: Remote<true>, typed: string, label: string | undefined);
    /**
     * The URL as the check before the handler read it; a handler gets no value that check did not
     * pass, so the typed text stands in only before it.
     */
    get url(): string;
    /** The place of the value in the input of the call, set once, by the call. */
    place(at: Path<string>): void;
    /**
     * The check of the URL before the handler, the one each hop of the read passes too.
     *
     * @returns URL_NOT_ALLOWED at the place of the value for a URL the remote does not read, else
     * undefined
     */
    issue(): Issue | undefined;
    bytes(limit: number): Promise<Uint8Array<ArrayBufferLike>>;
    text(limit: number): Promise<string>;
}
