export function codePointsIn(text: string) {
  let count = 0;
  for (const _ of text) count += 1;
  return count;
}
