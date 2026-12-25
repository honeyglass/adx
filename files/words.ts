export const wordOf = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;
