import { schemasAlong } from '#core';
export function schemaNameAt(schemas, place) {
    const named = place.named === undefined ? [] : [place.named];
    const along = [...named, ...schemasAlong(place.root, place.value, place.below)];
    return along
        .toReversed()
        .map(schema => Object.keys(schemas).find(name => schemas[name] === schema))
        .find(name => name !== undefined);
}
