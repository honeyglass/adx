import { knownSchemaStep, schemaStep } from '#core';
export const schema = {
    step: (name) => schemaStep(`shows the schema of ${name}`, name),
};
export const everySchema = knownSchemaStep('shows every command and its input', '');
