/** An object whose keys adx reads; a list is none, and neither is null. */
export const isRecord = (value) => typeof value === 'object' && value !== null && Array.isArray(value) === false;
