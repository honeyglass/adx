export const escaped = (char: string) => `\\u{${(char.codePointAt(0) ?? 0).toString(16)}}`;

export const oneLine = (text: string) => text.replace(/[\n\t]/g, escaped);
