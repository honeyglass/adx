import { RefusalError } from '@honeyglass/utils/ts';
import { checksOf } from "./checks.js";
export async function conformance(t, target, samples = {}) {
    const context = t;
    for (const check of await checksOf(context, target, samples)) {
        await context.test(check.name, async (sub) => {
            const { failed, todo } = await check.outcome();
            if (failed !== undefined)
                failedOn(failed);
            if (todo !== undefined)
                sub.todo(todo);
        });
    }
}
function failedOn({ next, reason, findings }) {
    throw new RefusalError({
        kind: 'fix',
        step: 'conformance',
        reason,
        next,
        cause: findings.join('\n'),
    });
}
