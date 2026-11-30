/**
 * The programs of one call: which a tool lists, and what starts when one of them runs.
 *
 * Runs, runsNow: the programs of a call, and those of the call that runs now.
 * Way: what a run starts: the program itself, a fake of the test, or a fake the kit serves.
 *
 * A handler runs a program through a value it imported, with no call at hand, so a call keeps
 * its runs among its values. A run goes only to a program its tool lists, and stands at a top
 * field of the command that runs (decision 93).
 *
 * Under the test kit a program is closed as the network is (decision 106): only its fake runs.
 * The kit is a call with fakes, as run(), invoke() and conformance make it, where the fake
 * answers in the process and a test may name the programs that really run, or a program whose
 * ADX_FAKES_ONLY holds the kit's token, which reads its fakes from the origins the kit serves.
 * A program with no fake is refused with the kit's mark, so the kit tells the refusal from one
 * a program prints itself.
 *
 * @example return new Runs(shell, around, fields).run(work);
 */
import {
  declaration,
  entered,
  FAKES_ONLY,
  kitMark,
  noProgramLead,
  refusedWith,
  UNKNOWN_STATE,
  valueOf,
} from '../core/index.ts';
import type { Program, ProgramFake, Surroundings } from '../core/index.ts';
import { declaredOf, setupIssuesOf } from './declared.ts';
import type { Declared } from './declared.ts';

type Named = { name: string; programs: readonly Program[] };

export type Way = 'real' | 'served' | { fake: ProgramFake };

export class Runs {
  readonly around: Surroundings;
  readonly #tool: Named;
  /** The top fields of the command that runs, where a run may stand. */
  readonly #fields: readonly string[];

  constructor(tool: Named, around: Surroundings, fields: readonly string[]) {
    this.#tool = tool;
    this.around = around;
    this.#fields = fields;
  }

  run<T>(work: () => Promise<T>) {
    return entered(this.around.scope, Runs, this, work);
  }

  /**
   * The declaration is checked here too, where it is used: a call of the kit's invoke() skips
   * the start checks.
   *
   * @returns what the program is
   * @throws a bug refusal, DECLARATION, for a program the tool does not list, or one whose
   * declaration lacks a part
   */
  listed(program: Program): Declared {
    const declared = declaredOf(program);
    if (declared === undefined || this.#tool.programs.includes(program) === false) {
      const name = declared?.name ?? 'that no program() made';
      throw bug(`a run goes to the program ${name}, and ${this.#tool.name} does not list it`);
    }
    const [wrong, ...more] = setupIssuesOf(program);
    if (wrong !== undefined) throw refusedWith([wrong, ...more], UNKNOWN_STATE);
    return declared;
  }

  /**
   * An allow-list (decision 93): the top fields of the command that runs.
   *
   * @throws a bug refusal, DECLARATION, for any other name
   */
  standsAt(at: unknown, name: string): string {
    if (typeof at === 'string' && this.#fields.includes(at)) return at;
    const said = typeof at === 'string' ? at : `of a ${typeof at}`;
    throw bug(`a run of ${name} stands at the field ${said}, which is no field of the command`);
  }

  /**
   * The one check of the kit's programs: in the process only a fake runs, or a program the test
   * names; a program the kit runs reads its fake from the kit; outside the kit, the program.
   *
   * @throws a bug refusal, DECLARATION with the kit's mark, for a program closed in a test
   */
  wayOf(program: Program, name: string): Way {
    const { fakes, real, env } = this.around;
    if (fakes === undefined) return (env[FAKES_ONLY] ?? '') === '' ? 'real' : 'served';
    const fake = fakes.find(
      (made): made is ProgramFake => 'program' in made && made.program === program,
    );
    if (fake !== undefined) return { fake };
    if (real?.includes(program) === true) return 'real';
    throw this.closed(name);
  }

  /** @returns the refusal of a program the kit keeps closed, since no fake stands for it */
  closed(name: string) {
    const token = this.around.env[FAKES_ONLY] ?? '';
    const mark = token === '' ? '' : kitMark(token);
    return bug(
      `${noProgramLead(name)}, and the test kit runs only its fakes: add a fake of ${name} to the samples${mark}`,
    );
  }
}

/** @throws a bug refusal, DECLARATION, for a program used while no call of its tool runs */
export function runsNow(): Runs {
  const runs = valueOf(Runs);
  if (runs instanceof Runs) return runs;
  throw bug('a program was used while no call of its tool ran');
}

/** A mistake of the tool: the call stops, and what it changed before is not known. */
export const bug = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);
