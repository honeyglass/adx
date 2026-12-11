/**
 * What the judge reads: the transcript of the fresh agent's run, and the rule lines of adxcheck.
 *
 * InitEvent, AssistantEvent, RateLimitEvent, ResultEvent: the four kinds of event a run of
 * `claude -p --output-format stream-json` without tools writes (Claude Code 2.1.345, measured),
 * each with the fields the judge reads.
 * Rules: the result of `adxcheck run --output json` when every probed rule is met.
 *
 * Each schema reads only the fields the judge decides by and lets the others pass: a later
 * version of Claude Code may add a field, and a field nobody reads decides nothing.
 */
import { z } from 'zod';

export const InitEvent = z.object({
  type: z.literal('system'),
  subtype: z.literal('init'),
  tools: z.array(z.string()),
  mcp_servers: z.array(z.unknown()),
});

export const AssistantEvent = z.object({
  type: z.literal('assistant'),
  message: z.object({ content: z.array(z.object({ type: z.string() })) }),
});

/** The state of the account's rate limit, which a run writes between its message and its result. */
export const RateLimitEvent = z.object({ type: z.literal('rate_limit_event') });

/** The run's end: `permission_denials` lists each tool call the run was refused. */
export const ResultEvent = z.object({
  type: z.literal('result'),
  subtype: z.literal('success'),
  is_error: z.literal(false),
  result: z.string(),
  permission_denials: z.array(z.unknown()).optional(),
});

export const Rules = z.object({
  rules: z.array(z.object({ rule: z.string(), status: z.string(), reason: z.string().optional() })),
});
