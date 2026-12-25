import { knownSchemaStep, schemaStep } from '#core';
import type { Step } from '#core';

export const schema = {
  step: (name: string): Step => schemaStep(`shows the schema of ${name}`, name),
};

export const everySchema = knownSchemaStep('shows every command and its input', '');
