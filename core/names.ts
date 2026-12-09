/**
 * The forms of the names a tool gives, which adx writes into paths, command lines and answers.
 *
 * nameIssue: a DECLARATION issue for a name without the form of its kind.
 *
 * Each form is an allow-list, so a sign it does not name, such as `/`, `.`, `;` or a space,
 * never reaches a path or a command line, whatever the author wrote; only the person widens one.
 * A tool name has the form of a skill name, a root, a stored kind and a program the form of a
 * key, a variable the form a shell gives one, and a version that of a token of RFC 9110, since
 * every request names it in `user-agent`.
 *
 * @example const issue = nameIssue('root', root.name);
 */
import { declaration } from './issues.ts';
import { NAME_FORMS } from './limits.ts';

/** @returns a DECLARATION issue for a name without the form of its kind, else undefined */
export function nameIssue(kind: keyof typeof NAME_FORMS, name: string) {
  const { form, called, says } = NAME_FORMS[kind];
  if (form.test(name)) return undefined;
  return declaration.issue(`${called} ${JSON.stringify(name)} is no ${says}`);
}
