import { $try, shown, trySync$ } from '@honeyglass/utils/ts';
import { declaration, inputTooLarge, NOTHING_CHANGED, placedAnew, publicAddressOf, Refused, refusedWith, } from '#core';
import { located } from "./located.js";
export class RemoteHandle {
    typed;
    #remote;
    #label;
    #at;
    #url;
    constructor(remote, typed, label) {
        this.typed = typed;
        this.#remote = remote;
        this.#label = label;
    }
    get url() {
        return this.#url ?? this.typed;
    }
    place(at) {
        this.#at ??= at;
    }
    issue() {
        const at = this.#at;
        if (at === undefined)
            return undefined;
        const checked = trySync$(() => publicAddressOf(this.typed, located().network, { at, from: undefined }));
        if (checked.error === null) {
            this.#url = checked.data;
            return undefined;
        }
        if (checked.error instanceof Refused)
            return checked.error.issues[0];
        throw checked.error;
    }
    async bytes(limit) {
        return this.#within(async (at) => {
            const bytes = await this.#remote.get(this.typed, 'bytes', { at: at[0] });
            if (bytes.length > limit)
                throw this.#tooLarge(limit, at);
            return bytes;
        });
    }
    async text(limit) {
        return this.#within(async (at) => {
            const text = await this.#remote.get(this.typed, 'text', { at: at[0] });
            if (located().disk.encode(text).length > limit)
                throw this.#tooLarge(limit, at);
            return text;
        });
    }
    #tooLarge(limit, at) {
        const name = this.#label === undefined ? shown(this.typed) : `The ${this.#label} ${shown(this.typed)}`;
        const issue = inputTooLarge.issue(`${name} holds more than ${limit} bytes`);
        return refusedWith([issue.at(at)], NOTHING_CHANGED);
    }
    // A file a handler parsed itself has no place, and no check of its URL ran, so it is not read.
    async #within(read) {
        const at = this.#at;
        if (at === undefined) {
            const message = `a remote file${this.#label === undefined ? '' : ` of the label ${this.#label}`} was read outside the input of the call, which alone places it at a field`;
            throw refusedWith([declaration.issue(message)], NOTHING_CHANGED);
        }
        const [field] = at;
        const { data, error } = await $try(read(at));
        if (error === null)
            return data;
        if (error instanceof Refused === false)
            throw error;
        const placed = (issue) => issue.path?.length === 1 && issue.path[0] === field ? issue.at(at) : issue;
        const [first, ...rest] = error.issues.map(placed);
        if (first === undefined)
            throw error;
        throw placedAnew(error, [first, ...rest], error);
    }
}
