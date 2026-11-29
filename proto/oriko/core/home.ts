// The two folders oriko may use: the data folder, and the working directory of the call.
import { cwd, envDir, root } from '@honeyglass/adx';

/** `~/.oriko`, with `cvs/NAME.json` and `profiles/NAME.json`. `--home` and `ORIKO_HOME` move it. */
export const home = root('home', envDir('ORIKO_HOME'), {
  does: 'holds the CVs, profiles and photos',
});
/** Where `build --out` writes. */
export const work = root('work', cwd, { does: 'takes the documents build writes' });

export const cvFile = (name: string) => home.file(`cvs/${name}.json`, { at: 'cv', as: 'CV' });
export const profileFile = (name: string) =>
  home.file(`profiles/${name}.json`, { at: 'profile', as: 'profile' });
// What read stores: the posting beside its profile, and the notes beside their CV.
export const postingFile = (name: string) =>
  home.file(`profiles/${name}.posting.md`, { at: 'profile', as: 'posting' });
export const notesFile = (name: string) =>
  home.file(`cvs/${name}.notes.md`, { at: 'cv', as: 'notes file' });

/** A CV or a profile as oriko writes it: plain JSON, indented, with a line break at its end. */
export const jsonText = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export const cvNames = async () =>
  (await home.list('cvs', '.json', { at: home, as: 'CV' })).map(file => file.stem);
export const profileNames = async () =>
  (await home.list('profiles', '.json', { at: home, as: 'profile' })).map(file => file.stem);
