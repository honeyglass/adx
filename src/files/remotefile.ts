/**
 * A file at an https URL a field of the call named, read through a public remote the tool lists.
 *
 * RemoteHandle: the remote file of a value with a scheme and `//`, made by inFile with `remote`.
 *
 * The call checks the URL by its text before the handler, beside the paths of the files, so a
 * refused address and a refused file of one call stand in one answer. A read sends through the
 * remote's own get, so its limits, its redirects and the mocks of a test hold as there, and each
 * read sends again. Every refusal stands at the place of the value in the input, such as
 * `notes.1`, where the get of a remote names only the field.
 *
 * @example const text = await new RemoteHandle(web, 'https://jobs.example.com/1', 'posting').text(4096);
 */
import { $try, readRefusal, shown, trySync$ } from '@honeyglass/utils/ts';
import {
  atField,
  declaration,
  inputTooLarge,
  NOTHING_CHANGED,
  publicAddressOf,
  Refused,
  refusedWith,
} from '../core/index.ts';
import type { Issue, Path, Remote, RemoteFile } from '../core/index.ts';
import { located } from './located.ts';

export class RemoteHandle implements RemoteFile {
  readonly typed: string;
  readonly #remote: Remote<true>;
  readonly #label: string | undefined;
  #at: Path<string> | undefined;
  #url: string | undefined;

  constructor(remote: Remote<true>, typed: string, label: string | undefined) {
    this.typed = typed;
    this.#remote = remote;
    this.#label = label;
  }

  /**
   * The URL as the check before the handler read it; a handler gets no value that check did not
   * pass, so the typed text stands in only before it.
   */
  get url() {
    return this.#url ?? this.typed;
  }

  /** The place of the value in the input of the call, set once, by the call. */
  place(at: Path<string>) {
    this.#at ??= at;
  }

  /**
   * The check of the URL before the handler, the one each hop of the read passes too.
   *
   * @returns URL_NOT_ALLOWED at the place of the value for a URL the remote does not read, else
   * undefined
   */
  issue(): Issue | undefined {
    const at = this.#at;
    if (at === undefined) return undefined;
    const checked = trySync$(() =>
      publicAddressOf(this.typed, located().network, { at, from: undefined }),
    );
    if (checked.error === null) {
      this.#url = checked.data;
      return undefined;
    }
    if (checked.error instanceof Refused) return checked.error.issues[0];
    throw checked.error;
  }

  async bytes(limit: number) {
    return this.#within(async at => {
      const bytes = await this.#remote.get(this.typed, 'bytes', { at: at[0] });
      if (bytes.length > limit) throw this.#tooLarge(limit, at);
      return bytes;
    });
  }

  async text(limit: number) {
    return this.#within(async at => {
      const text = await this.#remote.get(this.typed, 'text', { at: at[0] });
      if (located().disk.encode(text).length > limit) throw this.#tooLarge(limit, at);
      return text;
    });
  }

  // The remote reads the whole response up to its own bytes, so a smaller limit is checked here.
  #tooLarge(limit: number, at: Path<string>) {
    const name =
      this.#label === undefined ? shown(this.typed) : `The ${this.#label} ${shown(this.typed)}`;
    const issue = inputTooLarge.issue(`${name} holds more than ${limit} bytes`);
    return refusedWith([atField(issue, at)], NOTHING_CHANGED);
  }

  // The get of a remote takes the field alone, so an issue at the field moves to the whole place.
  // Only the call places a value of its input; one a handler parsed itself has no place, and its
  // URL no check before it, so it is not read. The message repeats no URL, which may hold a user.
  async #within<T>(read: (at: Path<string>) => Promise<T>) {
    const at = this.#at;
    if (at === undefined) {
      const message = `a remote file${this.#label === undefined ? '' : ` of the label ${this.#label}`} was read outside the input of the call, which alone places it at a field`;
      throw refusedWith([declaration.issue(message)], NOTHING_CHANGED);
    }
    const [field] = at;
    const { data, error } = await $try(read(at));
    if (error === null) return data;
    if (error instanceof Refused === false) throw error;
    const placed = (issue: Issue) =>
      issue.path?.length === 1 && issue.path[0] === field ? atField(issue, at) : issue;
    const [first, ...rest] = error.issues.map(placed);
    if (first === undefined) throw error;
    throw refusedWith(
      [first, ...rest],
      readRefusal(error.message)?.state ?? NOTHING_CHANGED,
      error,
    );
  }
}
