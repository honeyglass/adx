import { refBrand } from '#core';
const refs = new WeakMap();
class Keyed {
}
function made(list, role) {
    const ref = new Keyed();
    refs.set(ref, { list, role });
    return ref;
}
export const keyOf = (list) => made(list, 'key');
export const detailOf = (list) => made(list, 'detail');
export const refOf = (value) => refs.get(value);
