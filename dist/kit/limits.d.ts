/**
 * The constants of kit/.
 *
 * PROBE: the word the probes give where a call must not know it.
 * STORED_FILE, STORED_FILE_BYTES, STORED_FAILURE: the file of the fingerprints of stored kinds,
 * how much of it the kit reads, and what the kit says of a schema that left its fingerprint.
 * FRONTMATTER, FRONTMATTER_BYTES: the frontmatter of a skill, and how much of the skill the kit
 * reads to find it.
 * REPORT_NAME, REPORT_GAP, REPORT_STATUS: the columns of adxcheck report, as the guide shows it.
 * VALUED_OPTIONS, ENV_PAIR, SEED_PAIR, CONTROL: the options of adxcheck that take a value, the
 * forms of --env and --seed, and a control character.
 * ADXCHECK_STARTED, ADXCHECK_FIRST_STEP: the start answer of adxcheck, and its first step, a line.
 * UNFIT_INPUT_CODES, UNKNOWN_CALL_CODES: the codes of a field without a fitting value, and of an
 * unknown call.
 * NO_ROUTE, KIT_VARIABLES: what the kit's origin answers off its route, and the variables it sets.
 * RULES: the 16 rules of the README, each with the checks of conformance that cover it.
 *
 * @example const other = await probing.alone({ argv: ['schema', '--output', PROBE] });
 */
import type { LineStep } from '#command';
import type { Incoming } from '#core';
import type { Rule } from './rules.ts';
/** A command, option, word and field no tool has, since a tool names none with this prefix. */
export declare const PROBE = "adx-probe";
export declare const STORED_FILE = "adx.stored.json";
/** A mebibyte, far beyond the fingerprints of any tool. */
export declare const STORED_FILE_BYTES = 1048576;
/** Four KiB, far beyond a frontmatter with a name and a description. */
export declare const FRONTMATTER_BYTES = 4096;
/** The status of a rule starts at column 20, or two spaces after a longer name. */
export declare const REPORT_NAME = 20;
export declare const REPORT_GAP = 2;
/** The reason starts 13 characters after the status: "not probed" and three spaces. */
export declare const REPORT_STATUS = 13;
/** The options of adxcheck that take a value; a definition, from the guide's adxcheck section. */
export declare const VALUED_OPTIONS: string[];
/** A variable of --env: a name a shell takes, an equals sign, and any value. */
export declare const ENV_PAIR: RegExp;
/** A seed of --seed: the name of a root, an equals sign, and its directory, which may hold `=`. */
export declare const SEED_PAIR: RegExp;
/** A control character, which a terminal would act on. */
export declare const CONTROL: RegExp;
export declare const ADXCHECK_STARTED: {
    name: string;
    description: string;
    skill: null;
    commands: {
        command: string;
        description: string;
    }[];
};
export declare const ADXCHECK_FIRST_STEP: LineStep;
/** The frontmatter of a skill: its first line, then `name` and `description`, then its end. */
export declare const FRONTMATTER: RegExp;
export declare const STORED_FAILURE: {
    reason: string;
    next: string;
};
/**
 * The codes of an issue that says a call leaves a field open or gives it a value it does not
 * take: a step without requires must give every field it needs a fitting value. A definition,
 * from adx's own codes in the guide's "What every tool gets". A refusal of the tool's own, such
 * as an item the mock does not know, depends on the data and does not count.
 */
export declare const UNFIT_INPUT_CODES: Set<string>;
/**
 * The codes of an issue that says adx does not know a call: the command, an option, a word, a
 * value of a boolean, an option given twice, or --input. A definition, from adx's own codes in the
 * guide's "What every tool gets".
 */
export declare const UNKNOWN_CALL_CODES: Set<string>;
/** What the kit's own origin answers any request that is none of the kit's route. */
export declare const NO_ROUTE: Incoming;
/** The variables the kit always sets: a definition, from node/program.ts and kit/program.ts. */
export declare const KIT_VARIABLES: string[];
/** The 16 rules of the README, each with the checks of conformance that cover it. */
export declare const RULES: readonly Rule[];
