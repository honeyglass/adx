export const escaped = (char) => `\\u{${(char.codePointAt(0) ?? 0).toString(16)}}`;
export const oneLine = (text) => text.replace(/[\n\t]/g, escaped);
