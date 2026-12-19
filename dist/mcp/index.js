/**
 * The form of MCP: a step of an answer as a tool with its arguments.
 *
 * toolStep, toolName: one resolved step as MCP writes it, and the name of the tool of a command.
 * ToolStep: the schema of a step as MCP writes it, and its type.
 *
 * @example const written = writtenAnswer(answered, toolStep);
 */
export { toolName, toolStep } from "./step.js";
export { ToolStep } from "./step.schema.js";
