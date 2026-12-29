import type { Checked, Issue, Path, Schema, Unmixed } from '#core';
export declare function check<PartSchema extends Schema, const At extends string>(schema: PartSchema & Unmixed<PartSchema>, value: unknown, path: Path<At>, options?: {
    as: Schema;
}): {
    data: Checked<PartSchema>;
    issues: null;
} | {
    data: null;
    issues: [Issue<At>, ...Issue<At>[]];
};
