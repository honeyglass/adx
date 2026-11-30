/**
 * The constants of program/.
 *
 * OUTPUT_BYTES: how much of each output of a program adx keeps for the message of a failed run.
 * FAKE_MS, FAKE_BYTES: how long the test kit may take to answer for the fake of a program, and
 * the most it answers.
 *
 * @example const result = await port.run({ ...call, keep: OUTPUT_BYTES });
 */
/**
 * A mebibyte, the end of each stream: far beyond the 20 lines a message quotes (decision 100),
 * so a program that writes without end costs no more, and the note of a cut text counts the
 * lines of this end.
 */
export declare const OUTPUT_BYTES = 1048576;
/** Ten seconds: the kit answers from the process of the test, on the machine itself. */
export declare const FAKE_MS = 10000;
/** Sixty-four MiB, far beyond the files of any fake, so only a mistake reaches it. */
export declare const FAKE_BYTES = 67108864;
