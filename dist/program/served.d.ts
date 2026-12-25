import type { Incoming, Play, ProgramMock, Surroundings } from '#core';
export declare function servedBy(mocks: readonly ProgramMock[], hear: (run: string) => void, encode: (text: string) => Uint8Array): (method: string, path: string, body: string) => Incoming | undefined;
export declare function servedPlay(around: Surroundings, name: string, args: readonly string[]): Promise<Play | 'missing' | 'none' | {
    unread: string;
}>;
