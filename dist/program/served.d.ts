import type { Incoming, Play, ProgramMock, Surroundings } from '../core/index.ts';
/**
 * @param mocks - the mocks of programs the kit serves
 * @param hear - gets each run a mock answers, as one command line
 * @param encode - the UTF-8 bytes of a text
 * @returns what answers a request of the kit's own route: 404 for a name without a mock, 400
 * for a body that names no arguments or a mock that stands for nothing a mock may; and
 * undefined for any other request, which is none of the kit's own
 */
export declare function servedBy(mocks: readonly ProgramMock[], hear: (run: string) => void, encode: (text: string) => Uint8Array): (method: string, path: string, body: string) => Incoming | undefined;
/**
 * @param around - the variables and the network of the call
 * @param name - the name of the program
 * @param args - the arguments of the run, each place by its name, which the kit records
 * @returns what the mock plays; `missing`; `none` when the kit serves no origin or has no mock
 * of that name; or a text that says why the response of the kit could not be read
 */
export declare function servedPlay(around: Surroundings, name: string, args: readonly string[]): Promise<Play | 'missing' | 'none' | {
    unread: string;
}>;
