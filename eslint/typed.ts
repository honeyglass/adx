import type { Rule, SourceCode } from 'eslint';
import ts from 'typescript';

// The syntax tree of ESLint, whose types come from a package adx does not name.
export type Node = Parameters<SourceCode['getAncestors']>[0];

export type Typed = {
  program: ts.Program;
  checker: ts.TypeChecker;
  tsNodeOf: (node: Node) => ts.Node;
  typeOf: (node: Node) => ts.Type;
};

type Services = {
  program: ts.Program;
  esTreeNodeToTSNodeMap: { get(node: Node): ts.Node };
};

export function typedOf(context: Rule.RuleContext, rule: string): Typed {
  const services: unknown = context.sourceCode.parserServices;
  if (isServices(services) === false)
    throw new Error(`${rule} reads types: lint with parserOptions.projectService`);
  const { program } = services;
  const checker = program.getTypeChecker();
  const tsNodeOf = (node: Node) => services.esTreeNodeToTSNodeMap.get(node);
  return { program, checker, tsNodeOf, typeOf: node => checker.getTypeAtLocation(tsNodeOf(node)) };
}

export function locOf(context: Rule.RuleContext, node: ts.Node) {
  const { sourceCode } = context;
  return {
    start: sourceCode.getLocFromIndex(node.getStart()),
    end: sourceCode.getLocFromIndex(node.getEnd()),
  };
}

export function isReference(type: ts.Type): type is ts.TypeReference {
  const flags = 'objectFlags' in type ? type.objectFlags : 0;
  return typeof flags === 'number' && (flags & ts.ObjectFlags.Reference) !== 0;
}

// typescript-eslint answers its services untyped; the program is null where no project types it.
function isServices(value: unknown): value is Services {
  if (typeof value !== 'object' || value === null) return false;
  const program = 'program' in value ? value.program : null;
  return program !== null && program !== undefined && 'esTreeNodeToTSNodeMap' in value;
}
