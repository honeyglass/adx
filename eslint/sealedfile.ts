import type { AST, Rule, Scope, SourceCode } from 'eslint';
import ts from 'typescript';

const SEALED = /\.sealed\.ts$/;
// How deep a type is searched for a sealed class: through unions, type arguments and signatures.
const DEPTH = 4;

// The syntax tree of ESLint, whose types come from a package adx does not name.
type Node = Parameters<SourceCode['getAncestors']>[0];
type NodeOf<Kind extends Node['type']> = Extract<Node, { type: Kind }>;

type Typed = {
  checker: ts.TypeChecker;
  tsNodeOf: (node: Node) => ts.Node;
  typeOf: (node: Node) => ts.Type;
};
type Services = {
  program: ts.Program;
  esTreeNodeToTSNodeMap: { get(node: Node): ts.Node };
};
type Sealed = { name: string; file: string; path: string };
type Field = { node: ts.Node; name: string; hidden: boolean };
type Use = 'type' | 'made' | 'frozen' | 'prototype frozen' | 'extended' | 'exported' | 'used';

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'A sealed class stands in <job>.sealed.ts, with private fields, exported as a type only.',
    },
    messages: {
      field:
        "The field '{{name}}' of the sealed class '{{class}}' can be read or set from outside. Write it as a #private field.",
      value:
        "The sealed class '{{class}}' leaves its file as a value. Export it with 'export type { {{class}} }', so only this file makes one.",
      used: "The sealed class '{{class}}' is handed on as a value. Use it only in 'new {{class}}(…)' and in its own methods.",
      unmade:
        "No code of this file makes a '{{class}}'. A sealed class is made by the function that answers, in the same file.",
      empty: 'A <job>.sealed.ts file declares at least one sealed class.',
      elsewhere:
        "The class '{{class}}' is exported as a type only, which is the form of a sealed class. A sealed class stands in a '<job>.sealed.ts' file.",
      alias:
        "The class '{{class}}' has only private fields and leaves its file through '{{by}}' as a type, which is the form of a sealed class. A sealed class stands in a '<job>.sealed.ts' file.",
      claimed:
        "'{{text}}' says that a value is the sealed class '{{class}}'. Only the file that declares a sealed class says so: ask '{{file}}'.",
      member:
        "'{{text}}' reads the member '{{name}}' of the sealed class '{{class}}' outside its file, and a plain object can carry one of the same name. Ask a function of '{{file}}', which checks the brand.",
      extended:
        "The sealed class '{{class}}' is abstract or extends a class of another file. A sealed class extends only a sealed class of its own file.",
      unmarked:
        "No member an author sees names the type parameter '{{name}}' of the sealed class '{{class}}', and a declaration file holds no type of a private field, so nothing compares it. Mark it with 'in' or 'out', which the compiler holds against the private field that names it; where no member at all names it, with 'in out', so that two of its instantiations never stand for each other.",
      static:
        "The sealed class '{{class}}' has the public static member '{{name}}', which any holder of a value reaches through its 'constructor'. Write a function of the file, bound in a static block.",
      unfrozen:
        "Nothing freezes '{{what}}' of the sealed class '{{class}}', so code that holds a value can swap what the class is built on. Write 'Object.freeze({{what}})' below the class.",
    },
    schema: [],
  },
  create: context => {
    const typed = typedOf(context);
    const form = SEALED.test(context.filename)
      ? sealedFileListener(context, typed)
      : ordinaryFileListener(context, typed);
    return { ...form, ...everyFileListener(context, typed) };
  },
} satisfies Rule.RuleModule;

function sealedFileListener(context: Rule.RuleContext, typed: Typed): Rule.RuleListener {
  const classes = new Map<string, NodeOf<'ClassDeclaration'>>();
  const bases: { base: Node; name: string }[] = [];
  return {
    ClassDeclaration: node => {
      const declaration = typed.tsNodeOf(node);
      if (node.id === null || ts.isClassDeclaration(declaration) === false) return;
      classes.set(node.id.name, node);
      if (node.superClass) bases.push({ base: node.superClass, name: node.id.name });
      reportDeclaration(context, typed, node.id.name, declaration);
    },
    ExportNamedDeclaration: node => {
      if (node.declaration?.type !== 'ClassDeclaration') return;
      context.report({ node, messageId: 'value', data: { class: node.declaration.id.name } });
    },
    ExportDefaultDeclaration: node => {
      if (node.declaration.type !== 'ClassDeclaration') return;
      const name = node.declaration.id?.name ?? 'default';
      context.report({ node, messageId: 'value', data: { class: name } });
    },
    'Program:exit': (program: AST.Program) => {
      if (classes.size === 0) context.report({ node: program, messageId: 'empty' });
      for (const { base, name } of bases) {
        if (base.type === 'Identifier' && classes.has(base.name)) continue;
        context.report({ node: base, messageId: 'extended', data: { class: name } });
      }
      for (const [name, node] of classes) reportUses(context, typed, name, node);
    },
  };
}

function reportDeclaration(
  context: Rule.RuleContext,
  typed: Typed,
  name: string,
  declaration: ts.ClassDeclaration,
) {
  if ((ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Abstract) !== 0)
    context.report({
      loc: locOf(context, declaration),
      messageId: 'extended',
      data: { class: name },
    });
  for (const parameter of unmarkedOf(typed.checker, declaration))
    context.report({
      loc: locOf(context, parameter),
      messageId: 'unmarked',
      data: { class: name, name: parameter.name.text },
    });
  for (const member of declaration.members) {
    if (isStatic(member) === false) continue;
    if (member.name !== undefined && ts.isPrivateIdentifier(member.name)) continue;
    const data = { class: name, name: member.name ? nameOf(member.name) : '[index]' };
    context.report({ loc: locOf(context, member), messageId: 'static', data });
  }
  for (const field of fieldsOf(declaration)) {
    if (field.hidden) continue;
    const data = { class: name, name: field.name };
    context.report({ loc: locOf(context, field.node), messageId: 'field', data });
  }
}

function reportUses(
  context: Rule.RuleContext,
  typed: Typed,
  name: string,
  node: NodeOf<'ClassDeclaration'>,
) {
  const [variable] = context.sourceCode.getDeclaredVariables(node);
  const uses = (variable?.references ?? []).flatMap(reference => {
    const { identifier } = reference;
    if (identifier.type !== 'Identifier') return [];
    return [{ use: useOf(context, typed, reference, identifier), identifier }];
  });
  const kinds = new Set(uses.map(({ use }) => use));
  if (kinds.has('made') === false)
    context.report({ node, messageId: 'unmade', data: { class: name } });
  if (kinds.has('frozen') === false)
    context.report({ node, messageId: 'unfrozen', data: { class: name, what: name } });
  if (kinds.has('prototype frozen') === false)
    context.report({
      node,
      messageId: 'unfrozen',
      data: { class: name, what: `${name}.prototype` },
    });
  for (const { use, identifier } of uses) {
    const parent = context.sourceCode.getAncestors(identifier).at(-1) ?? identifier;
    if (use === 'exported')
      context.report({ node: parent, messageId: 'value', data: { class: name } });
    if (use === 'used')
      context.report({ node: identifier, messageId: 'used', data: { class: name } });
  }
}

function useOf(
  context: Rule.RuleContext,
  typed: Typed,
  reference: Scope.Reference,
  identifier: NodeOf<'Identifier'>,
): Use {
  if (isTypeOnly(reference)) return 'type';
  const ancestors = context.sourceCode.getAncestors(identifier);
  const [parent, grandparent] = [ancestors.at(-1), ancestors.at(-2)];
  if (parent?.type === 'NewExpression' && parent.callee === identifier) return 'made';
  if (isFreezeOf(parent, identifier)) return 'frozen';
  if (isPrototype(parent, identifier) && isFreezeOf(grandparent, parent)) return 'prototype frozen';
  if (parent?.type === 'ClassDeclaration' && parent.superClass === identifier) return 'extended';
  if (parent?.type !== 'ExportSpecifier') return 'used';
  const specifier = typed.tsNodeOf(parent);
  const typeOnly = ts.isExportSpecifier(specifier) && isTypeOnlyExport(specifier);
  return typeOnly ? 'type' : 'exported';
}

function ordinaryFileListener(context: Rule.RuleContext, typed: Typed): Rule.RuleListener {
  const classes = new Map<string, ts.ClassDeclaration>();
  const asValue = new Set<string>();
  const asType = new Set<string>();
  return {
    ClassDeclaration: node => {
      const declaration = typed.tsNodeOf(node);
      if (node.id === null || ts.isClassDeclaration(declaration) === false) return;
      classes.set(node.id.name, declaration);
    },
    ExportNamedDeclaration: node => {
      if (node.declaration?.type === 'ClassDeclaration') asValue.add(node.declaration.id.name);
      if (node.source) return;
      for (const specifier of node.specifiers) {
        if (specifier.local.type !== 'Identifier') continue;
        const typeOnly = isTypeExport(node) || isTypeExport(specifier);
        (typeOnly ? asType : asValue).add(specifier.local.name);
      }
    },
    'Program:exit': (program: AST.Program) => {
      for (const [name, declaration] of classes) {
        const loc = locOf(context, declaration);
        if (asType.has(name)) {
          context.report({ loc, messageId: 'elsewhere', data: { class: name } });
          continue;
        }
        if (hasPrivateFieldsOnly(declaration) === false || asValue.has(name)) continue;
        const by = leavesBy(typed.checker, declaration, typed.tsNodeOf(program));
        if (by !== undefined)
          context.report({ loc, messageId: 'alias', data: { class: name, by } });
      }
    },
  };
}

// A sealed class is read only in the file that declares it: another sealed file is outside too.
// A declaration merged with a sealed class adds members its body does not hold, in any file.
function everyFileListener(context: Rule.RuleContext, typed: Typed): Rule.RuleListener {
  return {
    MemberExpression: node => {
      const { property } = node;
      const name = property.type === 'Identifier' ? property.name : '[computed]';
      reportRead(context, typed, node, typed.typeOf(node.object), name);
    },
    ObjectPattern: node => {
      const keys = node.properties.flatMap(one =>
        one.type === 'Property' && one.key.type === 'Identifier' ? [one.key.name] : [],
      );
      reportRead(
        context,
        typed,
        node,
        destructuredOf(typed, node),
        keys.join(', ') || '[computed]',
      );
    },
    TSTypePredicate: (node: Node) => reportPredicate(context, typed, node),
    CallExpression: node => reportGuardCall(context, typed, node),
    // A class merges only with these two kinds (TypeScript handbook: Declaration Merging).
    TSInterfaceDeclaration: (node: Node) => reportMerged(context, typed, node),
    TSModuleDeclaration: (node: Node) => reportMerged(context, typed, node),
  };
}

function reportRead(
  context: Rule.RuleContext,
  typed: Typed,
  node: Node,
  held: ts.Type,
  name: string,
) {
  const found = sealedOf(typed.checker, held).find(one => isOutside(context, one));
  if (found === undefined) return;
  const text = context.sourceCode.getText(node);
  context.report({
    node,
    messageId: 'member',
    data: { text, name, class: found.name, file: found.file },
  });
}

// A pattern of an assignment is an object literal to TypeScript, whose own type is not the value's.
function destructuredOf(typed: Typed, node: NodeOf<'ObjectPattern'>) {
  const pattern = typed.tsNodeOf(node);
  return ts.isObjectLiteralExpression(pattern)
    ? typed.checker.getTypeOfAssignmentPattern(pattern)
    : typed.checker.getTypeAtLocation(pattern);
}

function isOutside(context: Rule.RuleContext, sealed: Sealed) {
  return sealed.path !== context.filename;
}

function reportPredicate(context: Rule.RuleContext, typed: Typed, node: Node) {
  const predicate = typed.tsNodeOf(node);
  if (ts.isTypePredicateNode(predicate) === false || predicate.type === undefined) return;
  const claimed = typed.checker.getTypeFromTypeNode(predicate.type);
  const found = sealedNamedIn(typed.checker, claimed, 0).find(one => isOutside(context, one));
  if (found === undefined) return;
  const text = context.sourceCode.getText(node);
  context.report({
    node,
    messageId: 'claimed',
    data: { text, class: found.name, file: found.file },
  });
}

function reportGuardCall(context: Rule.RuleContext, typed: Typed, node: NodeOf<'CallExpression'>) {
  const call = typed.tsNodeOf(node);
  if (ts.isCallExpression(call) === false) return;
  const signature = typed.checker.getResolvedSignature(call);
  if (signature === undefined) return;
  const predicate = typed.checker.getTypePredicateOfSignature(signature);
  if (predicate?.type === undefined) return;
  const home = signature.getDeclaration()?.getSourceFile().fileName;
  const found = sealedNamedIn(typed.checker, predicate.type, 0).find(
    one => isOutside(context, one) && one.path !== home,
  );
  if (found === undefined) return;
  const text = context.sourceCode.getText(node);
  context.report({
    node,
    messageId: 'claimed',
    data: { text, class: found.name, file: found.file },
  });
}

function reportMerged(context: Rule.RuleContext, typed: Typed, node: Node) {
  const declaration = typed.tsNodeOf(node);
  const merging = ts.isInterfaceDeclaration(declaration) || ts.isModuleDeclaration(declaration);
  if (merging === false) return;
  const found = sealedClassOf(typed.checker.getSymbolAtLocation(declaration.name));
  if (found === undefined) return;
  const added = ts.isInterfaceDeclaration(declaration)
    ? { messageId: 'field', names: declaration.members.map(member => member.name) }
    : { messageId: 'static', names: namesOfModule(declaration) };
  const name = added.names.map(one => (one ? nameOf(one) : '[index]')).join(', ');
  context.report({ node, messageId: added.messageId, data: { class: found.name, name } });
}

function namesOfModule(declaration: ts.ModuleDeclaration) {
  const statements =
    declaration.body && ts.isModuleBlock(declaration.body) ? declaration.body.statements : [];
  return statements.flatMap(statement => {
    if (ts.isVariableStatement(statement))
      return statement.declarationList.declarations.map(one => one.name).filter(ts.isIdentifier);
    const named = ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement);
    return named ? [statement.name] : [];
  });
}

// Every sealed class a value of the type is, through unions and intersections.
function sealedOf(checker: ts.TypeChecker, held: ts.Type): Sealed[] {
  const type = boundOf(checker, held);
  if (type.isUnionOrIntersection()) return type.types.flatMap(one => sealedOf(checker, one));
  const own = sealedClassOf(type.getSymbol());
  return own === undefined ? [] : [own];
}

// Every sealed class a type names, also in a type argument, a tuple or what a signature answers.
function sealedNamedIn(checker: ts.TypeChecker, named: ts.Type, depth: number): Sealed[] {
  if (depth > DEPTH) return [];
  const type = boundOf(checker, named);
  const own = sealedClassOf(type.getSymbol());
  const inner = innerTypes(checker, type).flatMap(one => sealedNamedIn(checker, one, depth + 1));
  return own === undefined ? inner : [own, ...inner];
}

function boundOf(checker: ts.TypeChecker, type: ts.Type) {
  const instantiable = (type.flags & ts.TypeFlags.Instantiable) !== 0;
  return (instantiable ? checker.getBaseConstraintOfType(type) : undefined) ?? type;
}

function sealedClassOf(symbol: ts.Symbol | undefined): Sealed | undefined {
  const home = symbol?.declarations?.find(
    one => ts.isClassDeclaration(one) && SEALED.test(one.getSourceFile().fileName),
  );
  if (symbol === undefined || home === undefined) return undefined;
  const path = home.getSourceFile().fileName;
  return { name: symbol.name, file: lastTwoParts(path), path };
}

function leavesBy(checker: ts.TypeChecker, declaration: ts.ClassDeclaration, source: ts.Node) {
  const wanted = declaration.name && checker.getSymbolAtLocation(declaration.name);
  const module = checker.getSymbolAtLocation(source);
  if (wanted === undefined || module === undefined) return undefined;
  const exported = checker.getExportsOfModule(module).find(one => {
    const type =
      one.flags & ts.SymbolFlags.TypeAlias
        ? checker.getDeclaredTypeOfSymbol(one)
        : checker.getTypeOfSymbol(one);
    return names(checker, type, wanted, 0);
  });
  return exported?.name;
}

function names(checker: ts.TypeChecker, type: ts.Type, wanted: ts.Symbol, depth: number): boolean {
  if (depth > DEPTH) return false;
  if (type.getSymbol() === wanted) return true;
  const signatures = [...type.getCallSignatures(), ...type.getConstructSignatures()];
  const taken = signatures.flatMap(signature =>
    signature.getParameters().map(one => checker.getTypeOfSymbol(one)),
  );
  return [...innerTypes(checker, type), ...taken].some(one =>
    names(checker, one, wanted, depth + 1),
  );
}

function innerTypes(checker: ts.TypeChecker, type: ts.Type) {
  const signatures = [...type.getCallSignatures(), ...type.getConstructSignatures()];
  return [
    ...(type.isUnionOrIntersection() ? type.types : []),
    ...(isReference(type) ? checker.getTypeArguments(type) : []),
    ...signatures.map(signature => signature.getReturnType()),
  ];
}

/**
 * The type parameters no member an author sees names, and that lack their mark: 'in' or 'out'
 * where a private member names the parameter, since the compiler holds the mark against that
 * member in this file, and 'in out' where no member at all names it, since the compiler then
 * takes any mark.
 */
function unmarkedOf(checker: ts.TypeChecker, declaration: ts.ClassDeclaration) {
  const members = declaration.members.filter(
    member => member.name !== undefined && isStatic(member) === false,
  );
  const hidden = members.filter(member => member.name && ts.isPrivateIdentifier(member.name));
  const seen = members.filter(member => hidden.includes(member) === false);
  return (declaration.typeParameters ?? []).filter(parameter => {
    const symbol = checker.getSymbolAtLocation(parameter.name);
    if (symbol === undefined) return false;
    const namedBy = (list: ts.ClassElement[]) => list.some(one => mentions(checker, one, symbol));
    if (namedBy(seen)) return false;
    const marks = (parameter.modifiers ?? []).map(modifier => modifier.kind);
    const inward = marks.includes(ts.SyntaxKind.InKeyword);
    const outward = marks.includes(ts.SyntaxKind.OutKeyword);
    return namedBy(hidden) ? inward === false && outward === false : (inward && outward) === false;
  });
}

function mentions(checker: ts.TypeChecker, node: ts.Node, symbol: ts.Symbol): boolean {
  if (ts.isIdentifier(node) && checker.getSymbolAtLocation(node) === symbol) return true;
  return ts.forEachChild(node, child => mentions(checker, child, symbol) || undefined) ?? false;
}

function hasPrivateFieldsOnly(declaration: ts.ClassDeclaration) {
  const fields = fieldsOf(declaration);
  return fields.length > 0 && fields.every(field => field.hidden);
}

// The members of an instance that hold data, whatever their syntax: a declared field, a parameter
// of the constructor that declares one, and an index signature.
function fieldsOf(declaration: ts.ClassDeclaration) {
  return declaration.members.flatMap((member): Field[] => {
    if (isStatic(member)) return [];
    if (ts.isPropertyDeclaration(member))
      return [
        { node: member, name: nameOf(member.name), hidden: ts.isPrivateIdentifier(member.name) },
      ];
    if (ts.isIndexSignatureDeclaration(member))
      return [{ node: member, name: '[index]', hidden: false }];
    if (ts.isConstructorDeclaration(member) === false) return [];
    return member.parameters
      .filter(parameter => ts.isParameterPropertyDeclaration(parameter, member))
      .map(parameter => ({ node: parameter, name: parameter.name.getText(), hidden: false }));
  });
}

function isStatic(member: ts.ClassElement) {
  return (ts.getCombinedModifierFlags(member) & ts.ModifierFlags.Static) !== 0;
}

function isTypeOnly(reference: Scope.Reference) {
  const typeOnly = 'isTypeReference' in reference && reference.isTypeReference === true;
  return typeOnly && 'isValueReference' in reference && reference.isValueReference !== true;
}

function isTypeOnlyExport(specifier: ts.ExportSpecifier) {
  return specifier.isTypeOnly || specifier.parent.parent.isTypeOnly;
}

function isTypeExport(node: Node) {
  return 'exportKind' in node && node.exportKind === 'type';
}

function isFreezeOf(node: Node | undefined, value: Node) {
  if (node?.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') return false;
  const { object, property, computed } = node.callee;
  const freeze = object.type === 'Identifier' && object.name === 'Object' && computed === false;
  return (
    freeze &&
    property.type === 'Identifier' &&
    property.name === 'freeze' &&
    node.arguments[0] === value
  );
}

function isPrototype(node: Node | undefined, value: Node): node is NodeOf<'MemberExpression'> {
  if (node?.type !== 'MemberExpression' || node.object !== value || node.computed) return false;
  return node.property.type === 'Identifier' && node.property.name === 'prototype';
}

function isReference(type: ts.Type): type is ts.TypeReference {
  const flags = 'objectFlags' in type ? type.objectFlags : 0;
  return typeof flags === 'number' && (flags & ts.ObjectFlags.Reference) !== 0;
}

function nameOf(name: ts.PropertyName) {
  return ts.isIdentifier(name) ? name.text : '[computed]';
}

function lastTwoParts(file: string) {
  return file.split('/').slice(-2).join('/');
}

function locOf(context: Rule.RuleContext, node: ts.Node) {
  const { sourceCode } = context;
  return {
    start: sourceCode.getLocFromIndex(node.getStart()),
    end: sourceCode.getLocFromIndex(node.getEnd()),
  };
}

function typedOf(context: Rule.RuleContext): Typed {
  const services: unknown = context.sourceCode.parserServices;
  if (isServices(services) === false)
    throw new Error('sealedfile reads types: lint with parserOptions.projectService');
  const checker = services.program.getTypeChecker();
  const tsNodeOf = (node: Node) => services.esTreeNodeToTSNodeMap.get(node);
  return { checker, tsNodeOf, typeOf: node => checker.getTypeAtLocation(tsNodeOf(node)) };
}

// typescript-eslint answers its services untyped; the program is null where no project types it.
function isServices(value: unknown): value is Services {
  if (typeof value !== 'object' || value === null) return false;
  const program = 'program' in value ? value.program : null;
  return program !== null && program !== undefined && 'esTreeNodeToTSNodeMap' in value;
}
