import type { Issue, Known, Sourced, Step } from '../core/index.ts';
/**
 * @param command - the command whose field it is
 * @param field - the field
 * @param given - the input of the call as its caller gave it
 * @returns the step, or undefined for a field without a source or without an option
 */
export declare function listStep(command: Sourced, field: string, given: Known['given']): Step | undefined;
/**
 * The list of a field helps an issue at the field itself, and at one item of a field that holds
 * a list, since the list says what each item may be; an issue at a deeper part gets no step
 * (decision 101), such as one at cv.pages. A field holds a list when the call gave it one, as
 * outside.ts checks each item of every list a call gives. An issue the source of that field raised gets none
 * either: the call that lists the field is the call that refused with it.
 *
 * @param command - the command whose field it is
 * @param issue - the issue, with the place it stands at
 * @param given - the input of the call as its caller gave it
 * @returns the step that lists the field's values, or undefined
 */
export declare function listStepAt(command: Sourced, issue: Issue, given: Known['given']): Step | undefined;
export declare function optionText(command: Sourced, field: string): string;
