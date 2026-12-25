import { entered, valueOf } from "./call.js";
import { declaration } from "./issues.js";
import { refusedWith } from "./refused.js";
import { HELD_KEY, NOTHING_CHANGED } from "./limits.js";
class Listed {
    tool;
    kinds;
    constructor(tool, kinds) {
        this.tool = tool;
        this.kinds = kinds;
    }
}
export const listing = (scope, tool, work) => entered(scope, Listed, new Listed(tool.name, tool.stored), () => entered(scope, HELD_KEY, { isHeld: false, outer: valueOf(HELD_KEY) }, work));
export function unlisted(kind, use) {
    const listed = valueOf(Listed);
    if (listed instanceof Listed && listed.kinds.includes(kind) === false) {
        const message = `${listed.tool} ${use} the stored kind ${kind.name}, and does not list it in stored`;
        return refusedWith([declaration.issue(message)], NOTHING_CHANGED);
    }
    return undefined;
}
