import { KIT_ORIGIN, MOCK_ORIGINS_VARIABLE } from "./limits.js";
export const kitOrigins = (env) => (env[MOCK_ORIGINS_VARIABLE] ?? '').split(',').filter(served => KIT_ORIGIN.test(served));
export const noProgramLead = (name) => `the program ${name} has no mock in this test`;
