import { z } from 'zod';
import type { Schema } from '#core';

export type Schemas = { readonly [name: string]: Schema };

export const jsonSchemaOf = (schema: z.core.$ZodType, io: 'input' | 'output') =>
  z.toJSONSchema(schema, { io, unrepresentable: 'any' });

export const bareSchemaOf = (schema: z.core.$ZodType) =>
  z.toJSONSchema(schema, { io: 'output', unrepresentable: 'any', metadata: z.registry() });
