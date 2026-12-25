class Place {
}
const places = new WeakMap();
export function runDirAt(path) {
    const made = Object.freeze(new Place());
    places.set(made, path);
    return made;
}
export const runPlaceOf = (value) => typeof value === 'object' && value !== null && places.has(value)
    ? { path: places.get(value) }
    : 'none';
class Linked {
}
const links = new WeakMap();
export function linkedDir(link) {
    const made = Object.freeze(new Linked());
    links.set(made, link);
    return made;
}
export const linkOf = (value) => typeof value === 'object' && value !== null ? links.get(value) : undefined;
