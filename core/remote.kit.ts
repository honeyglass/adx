/**
 * What a tool the test kit runs as a program reads of the kit: its origins, and its refusal.
 *
 * kitOrigins: the origins of a call that have the form the kit serves at.
 * noProgramLead: how the refusal of a program the kit keeps closed begins.
 *
 * They stand in core/, since remote/ closes the network by them and program/ the programs.
 *
 * @example const [origin] = kitOrigins(around.env);
 */
import { KIT_ORIGIN, MOCK_ORIGINS_VARIABLE } from './limits.ts';

/** @returns each origin the variable names that has the form the kit serves at, in its order */
export const kitOrigins = (env: Readonly<Record<string, string | undefined>>) =>
  (env[MOCK_ORIGINS_VARIABLE] ?? '').split(',').filter(served => KIT_ORIGIN.test(served));

/** @returns the start of the message of a run of a program that no mock stands for */
export const noProgramLead = (name: string) => `the program ${name} has no mock in this test`;
