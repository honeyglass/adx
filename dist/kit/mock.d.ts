import type { InsideKeys, Program, Remote } from '#core';
import type { Exit, Leaves } from '#program';
import type { Json, Reply } from '#remote';
export declare function mock(remote: Remote<false>, routes: Record<string, Json | Reply>): {
    readonly remote: Remote;
};
export declare function mock(remote: Remote<true>, routes: Record<string, string | Uint8Array | Reply>): {
    readonly remote: Remote;
};
export declare function mock<const Entries extends Leaves>(program: Program, leaves: (Entries & InsideKeys<Entries>) | Exit | 'missing' | 'timeout'): {
    readonly program: Program;
};
