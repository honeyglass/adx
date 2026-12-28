export function open(first: string, second?: string) {
  return `${first}${second ?? ''}`;
}
