import { optionName } from "./argv.js";
import { GAP } from "./limits.js";
// The fields of the input stand first among the options, then the options of adx.
export function helpFacts(help) {
    return {
        command: help.command,
        description: help.description,
        options: [
            ...help.fields.map(fieldFacts),
            ...help.options.map(({ option, type, description }) => ({ option, type, description })),
        ],
        ...(help.example === undefined ? {} : { example: help.example }),
    };
}
// A field of --input only has no option.
function fieldFacts(field) {
    return {
        ...(field.type === 'json' ? {} : { option: optionOf(field.field) }),
        field: field.field,
        type: field.type,
        ...(field.description === undefined ? {} : { description: field.description }),
        ...(field.required ? { required: true } : {}),
        ...(field.default === undefined ? {} : { default: field.default }),
        ...(field.repeats ? { repeats: true } : {}),
        ...(field.global ? { global: true } : {}),
        ...(field.lists ? { lists: true } : {}),
    };
}
export function helpText(help) {
    const rows = [...help.fields.map(fieldRow), ...help.options.map(optionRow)];
    const width = Math.max(...rows.map(([left]) => left.length)) + GAP;
    const lines = rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`.trimEnd());
    const example = help.example === undefined ? [] : ['', `example  ${JSON.stringify(help.example)}`];
    return [`${help.command}: ${help.description}`, '', ...lines, ...example, ''].join('\n');
}
function fieldRow(field) {
    const notes = [
        field.description,
        field.required ? 'required' : undefined,
        field.default === undefined ? undefined : `default ${JSON.stringify(field.default)}`,
        field.repeats ? 'repeats' : undefined,
        field.type === 'json' ? 'only in --input' : undefined,
    ];
    const left = field.type === 'json' ? field.field : usageOf(optionOf(field.field), field.type, field.type);
    return [left, notes.filter(note => note !== undefined).join('; ')];
}
const optionRow = (option) => [
    usageOf(option.option, option.type, option.valueName ?? option.type),
    option.description,
];
// A field has no valueName of its own, so its type stands for the value.
const usageOf = (option, type, valueName) => type === 'boolean' ? option : `${option} <${valueName}>`;
const optionOf = (field) => `--${optionName(field)}`;
