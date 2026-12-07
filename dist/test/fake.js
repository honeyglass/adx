import { isProgram, standing } from "../program/index.js";
import { routed } from "../remote/index.js";
export function mock(of, stands) {
    return isProgram(of) ? standing(of, stands) : routed(of, stands);
}
