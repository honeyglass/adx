import { DECIMAL } from "./limits.js";
export const isDecimal = (text) => DECIMAL.test(text);
