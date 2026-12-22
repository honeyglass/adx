import type { Issue, Known, PossibleValue, Sourced } from '#core';
import type { Asker } from './ask.ts';
/**
 * judged() only names the missing fields: their issues make a refusal, whose sources send no
 * request, and the check of a step after a success is none.
 *
 * @param command - the command of the call
 * @param known - the input of the call
 * @returns the issues of the values outside their lists, and of the missing fields
 */
export declare function outside(command: Sourced, known: Known): Promise<Issue[]>;
/**
 * The given fields are judged in rounds, until a round judges none.
 *
 * A source that needs a given field not judged yet waits for it, and is asked again in the next
 * round. Where that field was refused, it adds no second issue, since the call gave the field.
 *
 * Unknown is only a field whose source adx cannot ask, since a request was held back, and one that
 * needs only unknown fields first. A source that refuses by itself makes its field refused, as it
 * refuses the real call.
 *
 * @param command - the command of the call
 * @param known - the input of the call
 * @param ask - how a source is asked: asked() itself, whose refusal refuses the call, or a function
 * that answers the refusal
 * @returns the issues, each missing field a list needs first with a field whose list needs it, the
 * accepted input, which a source may get, and the unknown fields; any other judged field is refused
 */
export declare function judged(command: Sourced, known: Known, ask: Asker): Promise<{
    issues: Issue<string>[];
    needed: Map<string, string>;
    accepted: {
        [k: string]: unknown;
    };
    unknown: Set<string>;
}>;
/**
 * A source got every accepted field, so the call has accepted none of those it needs.
 *
 * @param names - the fields the source needs first
 * @param unknown - the unknown fields of the call
 * @returns whether the need refuses the call; one of unknown fields alone says nothing
 */
export declare const needsRefused: (names: readonly string[], unknown: ReadonlySet<string>) => boolean;
/**
 * A possible value is text, so a number stands in its list by its decimal form, and any other
 * value in none.
 *
 * @param value - one value of a field
 * @param values - the list of the field's source
 * @returns whether the list holds the value
 */
export declare function isListed(value: unknown, values: readonly PossibleValue[]): boolean;
