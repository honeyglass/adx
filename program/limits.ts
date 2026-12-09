/**
 * The constants of program/.
 *
 * OUTPUT_BYTES: how much of each output of a program adx keeps for the message of a failed run.
 * MOCK_MS, MOCK_BYTES: how long the test kit may take to answer for the mock of a program, and
 * the most it answers.
 * EXIT_MAX: the largest exit code a mock ends with.
 * LINE_END: the byte that ends the head of what the kit answers for the mock of a program.
 *
 * @example const result = await port.run({ ...call, keep: OUTPUT_BYTES });
 */

/**
 * A mebibyte, the end of each stream: far beyond the 20 lines a message quotes, so a program that
 * writes without end costs no more, and the note of a cut text counts the lines of this end.
 */
export const OUTPUT_BYTES = 1_048_576;

/** Ten seconds: the kit answers from the process of the test, on the machine itself. */
export const MOCK_MS = 10_000;

/** Sixty-four MiB, far beyond the files of any mock, so only a mistake reaches it. */
export const MOCK_BYTES = 67_108_864;

/**
 * A definition, from POSIX `exit()`: a process ends with the low 8 bits of its status, so an
 * exit code is a whole number from 0 to 255.
 */
export const EXIT_MAX = 255;

/** The byte that ends the head: a line feed, which JSON.stringify never writes. */
export const LINE_END = 10;
