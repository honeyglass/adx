export const isArray = (value) => Array.isArray(value);
export const isRecord = (value) => typeof value === 'object' && value !== null && Array.isArray(value) === false;
