export function bagged(first: string, parts: { second?: string }) {
  return `${first}${parts.second ?? ''}`;
}
