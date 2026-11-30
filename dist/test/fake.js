import { isProgram, standing } from "../program/index.js";
import { routed } from "../remote/index.js";
export function fake(of, stands) {
    return isProgram(of) ? standing(of, stands) : routed(of, stands);
}
