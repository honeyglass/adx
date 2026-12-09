import { bareSchemaOf } from '#schemas';
import { formatsOf } from '#stored';
import { fingerprintsIn } from "./answer.schema.js";
import { STORED_FILE, STORED_FILE_BYTES } from "./limits.js";
/** @returns one finding per format whose schema changed under its number */
export async function storedFindings(directory, kinds) {
    const node = await import('#node');
    const path = `${directory}/${STORED_FILE}`;
    const before = node.textAt(path, STORED_FILE_BYTES);
    const kept = fingerprintsIn(before);
    const prints = kinds.map(kind => ({ kind, now: fingerprintsOf(kind, node.digestOf) }));
    const findings = prints.flatMap(({ kind, now }) => Object.entries(now)
        .filter(([version, print]) => (kept[kind.name]?.[version] ?? print) !== print)
        .map(([version]) => changed(kind, Number(version))));
    const all = {
        ...kept,
        ...Object.fromEntries(prints.map(({ kind, now }) => [kind.name, { ...now, ...kept[kind.name] }])),
    };
    const after = `${JSON.stringify(all, null, 2)}\n`;
    if (findings.length === 0 && after !== before)
        node.keep(path, after);
    return findings;
}
const fingerprintsOf = (kind, digestOf) => Object.fromEntries(formatsOf(kind).map(({ version, schema }) => [
    `${version}`,
    digestOf(JSON.stringify(bareSchemaOf(schema))),
]));
function changed(kind, version) {
    if (version !== kind.version)
        return `${kind.name}: the schema of version ${version} changed, and files of version ${version} still hold the old one. Put it back.`;
    return `${kind.name}: the schema changed, but its version is still ${version}.\nRaise it to ${version + 1} and add .from(${version}, ...) for the old files.`;
}
