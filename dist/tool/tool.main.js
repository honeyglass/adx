import { trySync$ } from '@honeyglass/utils/ts';
import { call, lostAnswer } from "./call.js";
export async function main(spec) {
    const node = await import('#node');
    const around = node.around();
    const out = node.output();
    node.catchLost(error => lost(out, spec, around, error));
    out.answer(await call(spec, around));
}
function lost(out, spec, around, error) {
    const { error: broke } = trySync$(() => out.bug(lostAnswer(spec, around, error)));
    if (broke !== null)
        out.stop();
}
