import { isProgram, standing } from '#program';
import { routed } from '#remote';
export function mock(of, stands) {
    return isProgram(of) ? standing(of, stands) : routed(of, stands);
}
