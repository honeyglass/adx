export function strict(first: string, second: string) {
  return `${first}${second}`;
}
export function loose(first: string) {
  return first;
}
export function shown(text: string, width?: number) {
  return text.padEnd(width ?? 0);
}
