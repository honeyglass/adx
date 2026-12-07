/**
 * A part of the input checked in the handler, such as a part whose schema stored data picks.
 *
 * check: the checked value, or one INVALID_INPUT issue per problem, each at the path plus its
 * place.
 *
 * A key an object of the schema does not name is a problem too, as in the input of a command.
 *
 * check() refuses no value: the handler reports the issues with refuse(), beside issues of other
 * checks, so one answer names them all. A schema of a kind the check cannot look into, such as a
 * map, is a DECLARATION error it throws, since no value could pass it checked; a schema the tool
 * lists is refused at startup already. The issues are placed in the checked schema, so the tool
 * that answers them names the schema the tool registers, or the schema of the command that ran.
 * With `as`, that schema stands in for the checked one; what is checked does not change.
 *
 * @example const said = check(ABOUT[friend.kind], about, ['about']);
 */
import type { z } from 'zod';
import type { Issue, Path } from '../core/index.ts';
/**
 * @param schema - the schema the part must pass
 * @param value - the part
 * @param path - where the part stands: a field of the command first, then keys and indexes
 * @param options - `as`, the schema the issues name in place of the checked one
 * @returns the checked value with `issues: null`, or `data: null` with at least one issue
 * @throws a bug refusal, DECLARATION, for a schema of a kind the check cannot look into
 */
export declare function check<S extends z.ZodType, const P extends string>(schema: S, value: unknown, path: Path<P>, options?: {
    as: z.ZodType;
}): {
    data: z.output<S>;
    issues: null;
} | {
    data: null;
    issues: [Issue<P>, ...Issue<P>[]];
};
