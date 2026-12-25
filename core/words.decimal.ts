import { DECIMAL } from './limits.ts';

export const isDecimal = (text: string) => DECIMAL.test(text);
