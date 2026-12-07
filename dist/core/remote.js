/** @returns the start of the message of a request to the remote that no mock answers */
export const noMockLead = (name) => `the remote ${name} has no mock in this test`;
/** @returns the end of that message, with the token the kit closed the network with */
export const kitMark = (token) => ` [kit ${token}]`;
/**
 * The token every request carries under ADX_MOCKS_ONLY, in place of the one of its variable: a
 * program cannot tell the kit from a caller posing as it, so no secret leaves.
 */
export const KIT_TOKEN = 'adx-kit-token';
