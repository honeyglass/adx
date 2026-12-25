import type { Issue, Path, Remote, RemoteFile } from '#core';
export declare class RemoteHandle implements RemoteFile {
    #private;
    readonly typed: string;
    constructor(remote: Remote<true>, typed: string, label: string | undefined);
    get url(): string;
    place(at: Path<string>): void;
    issue(): Issue | undefined;
    bytes(limit: number): Promise<Uint8Array<ArrayBufferLike>>;
    text(limit: number): Promise<string>;
}
