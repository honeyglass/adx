import { z } from 'zod';
export const jsonSchemaOf = (schema, io) => z.toJSONSchema(schema, { io, unrepresentable: 'any' });
export const bareSchemaOf = (schema) => z.toJSONSchema(schema, { io: 'output', unrepresentable: 'any', metadata: z.registry() });
