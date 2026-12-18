import { Issue } from '#core';
import type { Disk, Network } from '#core';
import type { ResolvedSpec } from './tool.ts';
/**
 * One DECLARATION issue per mistake of the setup that the compiler cannot see.
 *
 * The mistakes: in the command table, per command an `after`, a keyOf or a detailOf names that
 * the tool does not list, per `after` of the tool that it does not list in `next`, per `after`
 * for a code made in the process, listed or not, whose function answers no list of steps or a
 * step that command.step(), schema.step() or step() did not make, per
 * step of an `after` for a code that names a command the tool does not list, no command, or a
 * name `schema` does not know, for a command or a group named
 * `schema`, per name of `schemas` that is no word or has the word of a command, per list whose
 * pages or detail command do not fit, per effect with `apply` and no `apply.verify`, per effect
 * whose `apply.output`, or whose `plan.output` beside it, is no z.object(), per key an effect
 * declares in both `plan.output` and `apply.output`, per effect whose `apply.output`, or whose
 * `plan.output` beside `apply`, takes other keys, per effect with `apply` and no `apply.output`,
 * per read without `output`, per effect without `plan.output`, per list without `item`, per id()
 * field without a source, per place where an example fails the input of its command, per remote
 * whose own URL or token cannot work, per program whose declaration lacks a part or has one
 * without its form, per stored kind whose versions do not run from the newest down or whose format
 * has a field `version`, for a skill whose name has not the form of one, per code made in two
 * ways, under a name of adx or without the form of a code, and per name of the tool, a root, a
 * stored kind or a variable without its form, or a root named like an option of adx, per root
 * without a `description`, per place of an input or of `schemas` whose kind of schema the walks
 * for unknown keys and line breaks cannot look into, per such place of an `output`, `item`,
 * `plan.output` or `apply.output`, per path field of an input without its `label`, and per root
 * whose `readOnly` is no boolean and per file to write into a root that only reads, and per file
 * field whose remote the tool does not list or is not public.
 *
 * @param spec - what the call reads of the tool
 * @param network - the parser of the call, which reads each URL as its requests would
 * @param disk - the disk of the call, which turns the file URL of a root into its path as a use does
 */
export declare function setupIssues(spec: ResolvedSpec, network: Network, disk: Disk): Issue[];
