import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { disk } from "./disk.js";
import { hold } from "./run.held.js";
import { network } from "./network.js";
import { programs } from "./run.js";
import { scope } from "./around.scope.js";
export function scratch(cwd) {
    const made = mkdtempSync(join(tmpdir(), 'adx-run-'));
    const home = join(made, 'home');
    mkdirSync(home);
    const tmp = join(made, 'tmp');
    mkdirSync(tmp);
    const work = cwd === undefined ? join(made, 'work') : resolve(cwd);
    if (cwd === undefined)
        mkdirSync(work);
    const remove = hold(() => rmSync(made, { recursive: true, force: true }));
    return { directory: made, home, tmp, cwd: work, disk, scope, network, programs, remove };
}
export function seeded(seed, directory) {
    cpSync(resolve(seed), directory, { recursive: true });
}
