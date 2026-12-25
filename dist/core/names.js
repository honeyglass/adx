import { declaration } from "./issues.js";
import { NAME_FORMS } from "./limits.js";
export function nameIssue(kind, name) {
    const { form, called, says } = NAME_FORMS[kind];
    if (form.test(name))
        return undefined;
    return declaration.issue(`${called} ${JSON.stringify(name)} is no ${says}`);
}
