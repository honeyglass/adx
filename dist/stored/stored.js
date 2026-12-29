import { shown, trySync$ } from '@honeyglass/utils/ts';
import { aboutText, declaration, nearestIssues, NOTHING_CHANGED, refusedWith, safeParse, storedInvalid, unlisted, } from '#core';
import { newerVersion } from "./issues.js";
class Kind {
    name;
    version;
    formats;
    #up;
    constructor(name, formats, up) {
        this.name = name;
        this.version = formats[0].version;
        this.formats = formats;
        this.#up = up;
    }
    migrate(version, schema, up) {
        const toCurrent = (old) => this.#up(up(old));
        return new Kind(this.name, [...this.formats, formatOf(version, schema, toCurrent)], toCurrent);
    }
    stringify(value) {
        const refusal = unlisted(this, 'writes');
        if (refusal !== undefined)
            throw refusal;
        return JSON.stringify(Object.assign({ version: this.version }, value, { version: this.version }));
    }
    parse(text) {
        const { name } = this;
        const refusal = unlisted(this, 'reads');
        if (refusal !== undefined)
            throw refusal;
        const json = trySync$(() => JSON.parse(text));
        if (json.error !== null)
            throw unreadable(name, of => storedInvalid.issue(`${of} holds no JSON`), json.error);
        const { version, fields } = numbered(json.data);
        if (isNewer(version, this.version))
            throw unreadable(name, of => newerVersion.issue(newer(of, version, this.version)));
        if (isVersion(version) === false)
            throw unreadable(name, of => storedInvalid.issue(`${of} has the version ${JSON.stringify(version)}`));
        const format = this.formats.find(declared => declared.version === version);
        if (format === undefined)
            throw unreadable(name, of => storedInvalid.issue(`${of} is of version ${version}, which the tool does not declare`));
        const read = format.read(fields);
        if ('failure' in read)
            throw unreadable(name, of => storedInvalid.issue(`${of} of version ${version} fails its schema ${read.failure}`));
        return format === this.formats[0] ? read.data : this.#current(read.data, version);
    }
    #current(value, from) {
        const read = this.formats[0].read(value);
        if ('data' in read)
            return read.data;
        const message = `the step up from version ${from} of the stored kind ${this.name} answers no ${this.name} of version ${this.version}: ${read.failure}`;
        throw refusedWith([declaration.issue(message)], NOTHING_CHANGED);
    }
}
export function stored(name, version, schema) {
    const same = (value) => value;
    return new Kind(name, [formatOf(version, schema, same)], same);
}
export const formatsOf = (kind) => kind instanceof Kind ? kind.formats : [];
export const isVersion = (version) => typeof version === 'number' && Number.isSafeInteger(version) && version >= 1;
function formatOf(version, schema, toCurrent) {
    return {
        version,
        schema,
        read: fields => {
            const result = safeParse(schema, fields);
            if (result.success)
                return { data: toCurrent(result.data) };
            const [first] = result.error.issues.flatMap(nearestIssues);
            return { failure: `at ${shown(first?.path.join('.') ?? '')}: ${first?.message}` };
        },
    };
}
function numbered(json) {
    const isObject = typeof json === 'object' && json !== null;
    if (isObject && 'version' in json) {
        const { version, ...fields } = json;
        return { version, fields };
    }
    return { version: 1, fields: json };
}
const isNewer = (version, current) => typeof version === 'number' && Number.isFinite(version) && version > current;
const newer = (of, version, current) => `${of} is of version ${version}, and the tool reads version ${current} at most`;
function unreadable(name, issueOf, cause) {
    const said = (of) => refusedWith([issueOf(of)], NOTHING_CHANGED, cause);
    return aboutText(said(`a stored ${name}`), ({ label, path }) => said(label ?? `the ${name} file ${shown(path)}`));
}
