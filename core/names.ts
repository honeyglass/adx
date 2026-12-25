import { declaration } from './issues.ts';
import { NAME_FORMS } from './limits.ts';

export function nameIssue(kind: keyof typeof NAME_FORMS, name: string) {
  const { form, called, says } = NAME_FORMS[kind];
  if (form.test(name)) return undefined;
  return declaration.issue(`${called} ${JSON.stringify(name)} is no ${says}`);
}
