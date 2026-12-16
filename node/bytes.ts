/**
 * The size of a text in the bytes of UTF-8, as stdout carries it.
 *
 * byteLength: that size, for the test kit's count of what a call wrote beside its answer.
 *
 * @example const bytes = node.byteLength(beside);
 */
export const byteLength = (text: string) => Buffer.byteLength(text, 'utf8');
