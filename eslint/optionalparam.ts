import type { Rule } from 'eslint';
import { join, relative } from 'node:path';
import { trySync$ } from '@honeyglass/utils/ts';
import ts from 'typescript';
import { isReference, locOf, typedOf, type Node, type Typed } from './typed.ts';

type Options = { public: string[] };
// The signatures of one value or member: more than one where it is overloaded.
type Callable = readonly ts.Signature[];
// One argument a call may give: a parameter, or an element of a rest parameter's tuple.
type Slot = { parameter: ts.ParameterDeclaration; name: string; optional: boolean; void: boolean };
type Part = { type: ts.Type; whole: ts.Type };
type Argument = { type: ts.Type; label: string };
type Key = { label: string; declared: string; origin: ts.Node | string };
// The facts the reader of keys holds on its path, each with the depth of the reading that added
// it: the readings it is inside, the identities it entered, the types whose type arguments it read,
// and the declarations of the keys it went through.
type Path = { depth: number; on: ReadonlyMap<string, number> };
// The facts a reading asked of the path, each with the depth that held it, or undefined.
type Asked = Map<string, number | undefined>;
type Found = { keys: Key[]; asked: Asked };
type Reading = { at: string; path: Path; facts: string[] };
type Identities = {
  checker: ts.TypeChecker;
  ids: Map<object, number>;
  identities: Map<ts.Type, string>;
};
type Reader = Identities & { cwd: string };
type KeyWalk = Reader & { held: Map<string, ReadonlyMap<string, boolean>[]> };
// Where a walk starts, and the type it starts at.
type Start = { where: string; type: string };
type Walk = Identities & {
  callables: Map<ts.Type, Callable[]>;
  seen: Set<ts.Type>;
  entered: Set<string>;
};
type Door = { callables: Callable[]; slots: Map<ts.Node, Slot[]> };
type Report = (parameter: ts.Node, messageId: string, data: Record<string, string>) => void;

// What each door hands out, per program, which ESLint keeps while it lints one project.
const doors = new WeakMap<ts.Program, Map<string, Door>>();

export default {
  meta: {
    type: 'problem',
    docs: { description: 'A function another directory calls takes every parameter.' },
    messages: {
      optional:
        "'{{name}}' is handed out by {{door}}, and its parameter '{{parameter}}' may be left out. A caller that leaves it out skips what it carries: take every parameter.",
      optionalkey:
        "'{{name}}' is handed out by {{door}}, and the key '{{key}}' of its parameter '{{parameter}}' may be left out; {{declared}} declares it. A caller that leaves it out skips what it carries: take every key, with undefined where a caller has none.",
      omitted:
        "This call leaves out '{{parameter}}' of '{{name}}'. A call inside adx passes every parameter, so no way skips what one carries.",
    },
    schema: [
      {
        type: 'object',
        properties: { public: { type: 'array', items: { type: 'string' } } },
        required: ['public'],
        additionalProperties: false,
      },
    ],
  },
  create: context => {
    const typed = typedOf(context, 'optionalparam');
    const door = doorOf(context);
    const handed = handedOut(typed, context.cwd, door);
    const open = optionsOf(context).public.map(one => publicDoorOf(typed, context.cwd, one));
    return {
      Program: (node: Node) => {
        const file = typed.tsNodeOf(node).getSourceFile();
        const report = reporterOf(context);
        const reader = {
          checker: typed.checker,
          cwd: context.cwd,
          ids: new Map(),
          identities: new Map(),
        };
        for (const callable of handed.callables) {
          const declarations = callable.map(signature => signature.getDeclaration());
          if (declarations.some(declaration => isPublic(open, declaration))) continue;
          if (declarations.some(declaration => declaration.getSourceFile() === file))
            reportCallable(reader, callable, { door, file, report });
        }
        reportCalls(typed, file, { open, report });
      },
    };
  },
} satisfies Rule.RuleModule;

function reportCallable(
  reader: Reader,
  callable: Callable,
  at: { door: string; file: ts.SourceFile; report: Report },
) {
  const slots = callable.map(signature => slotsOf(reader.checker, signature));
  const fewest = Math.min(...slots.map(fewestOf));
  for (const [index, signature] of callable.entries()) {
    const declaration = signature.getDeclaration();
    if (declaration.getSourceFile() !== at.file) continue;
    const data = { name: nameOf(declaration), door: at.door };
    for (const parameter of declaration.parameters) {
      const named = { ...data, parameter: nameOfParameter(parameter) };
      for (const key of optionalKeysOfParameter(reader, parameter))
        at.report(parameter, 'optionalkey', { ...named, key: key.label, declared: key.declared });
      if (parameter.initializer !== undefined) at.report(parameter, 'optional', named);
    }
    for (const slot of (slots[index] ?? []).slice(fewest))
      at.report(slot.parameter, 'optional', { ...data, parameter: slot.name });
  }
}

/**
 * Refuses a call inside adx that gives fewer arguments than a callable a door of the package hands
 * out declares.
 */
function reportCalls(typed: Typed, node: ts.Node, at: { open: Door[]; report: Report }) {
  if (ts.isCallExpression(node) || ts.isNewExpression(node)) reportCall(typed, node, at);
  ts.forEachChild(node, child => reportCalls(typed, child, at));
}

function reportCall(
  typed: Typed,
  call: ts.CallExpression | ts.NewExpression,
  at: { open: Door[]; report: Report },
) {
  const declaration = typed.checker.getResolvedSignature(call)?.getDeclaration();
  if (declaration === undefined) return;
  const slots = at.open.map(door => door.slots.get(declaration)).find(found => found !== undefined);
  const given = call.arguments ?? [];
  if (slots === undefined || given.some(ts.isSpreadElement)) return;
  const name = nameOf(declaration);
  for (const slot of slots.slice(given.length))
    at.report(call, 'omitted', { name, parameter: slot.name });
}

/** The arguments a signature takes, a rest parameter's tuple taken apart up to its open end. */
function slotsOf(checker: ts.TypeChecker, signature: ts.Signature): Slot[] {
  return signature.getDeclaration().parameters.flatMap(parameter => {
    if (isThis(parameter)) return [];
    const type = checker.getTypeAtLocation(parameter);
    const name = nameOfParameter(parameter);
    if (parameter.dotDotDotToken === undefined) {
      const optional = checker.isOptionalParameter(parameter);
      return [{ parameter, name, optional, void: acceptsVoid(type) }];
    }
    const flags = tupleFlagsOf(type);
    const open = flags.findIndex(flag => (flag & ts.ElementFlags.Variable) !== 0);
    return flags.slice(0, open === -1 ? flags.length : open).map((flag, index) => {
      const optional = (flag & ts.ElementFlags.Optional) !== 0;
      return { parameter, name: `${name}[${index}]`, optional, void: false };
    });
  });
}

/** The fewest arguments a call of the signature gives, as the type checker counts them. */
function fewestOf(slots: Slot[]) {
  let fewest = slots.findLastIndex(slot => slot.optional === false) + 1;
  // TypeScript lets a call leave out a trailing parameter whose type takes void.
  while (fewest > 0 && slots[fewest - 1]?.void === true) fewest -= 1;
  return fewest;
}

function optionalKeysOfParameter(reader: Reader, parameter: ts.ParameterDeclaration) {
  const type = reader.checker.getTypeAtLocation(parameter);
  const taken =
    parameter.dotDotDotToken === undefined
      ? [type]
      : partsOf(reader.checker, type).flatMap(part =>
          referenceArgumentsOf(reader.checker, part.type).map(argument => argument.type),
        );
  const keys = new Map<ts.Node | string, Key>();
  const place = `${relative(reader.cwd, parameter.getSourceFile().fileName)}:${lineOf(parameter)}`;
  const where = `the parameter '${nameOfParameter(parameter)}' (${place})`;
  const walk = { ...reader, held: new Map() };
  const path = { depth: 0, on: new Map() };
  const found = walked(() => taken.flatMap(one => optionalKeysOf(walk, one, '', path).keys), {
    where,
    type: reader.checker.typeToString(type),
  });
  for (const key of found) if (keys.has(key.origin) === false) keys.set(key.origin, key);
  return [...keys.values()];
}

function optionalKeysOf(walk: KeyWalk, type: ts.Type, at: string, path: Path): Found {
  return joined(partsOf(walk.checker, type).map(part => keysOfPart(walk, part, at, path)));
}

/**
 * The one place that holds a reading for the walk: by its type, its whole and the answers its
 * subtree took from the path above it.
 */
function keysOfPart(walk: KeyWalk, part: Part, at: string, path: Path): Found {
  const reading = `reading ${idOf(walk.ids, part.type)}|${idOf(walk.ids, part.whole)}`;
  if (path.on.has(reading)) return answered(path, [reading]);
  const held = walk.held.get(reading) ?? [];
  const same = held.find(answers => answersOn(path, answers));
  if (same !== undefined) return answered(path, [...same.keys()]);
  const found = joined([
    answered(path, [reading]),
    readPart(walk, part, { at, path, facts: [reading] }),
  ]);
  const above = new Map([...found.asked].filter(([, depth]) => (depth ?? -1) < path.depth));
  const answers = new Map([...above].map(([fact, depth]) => [fact, depth !== undefined]));
  walk.held.set(reading, [...held, answers]);
  return { keys: found.keys, asked: above };
}

function readPart(walk: KeyWalk, part: Part, reading: Reading): Found {
  const { checker } = walk;
  const identity = identityOf(walk, part.type);
  const entered = `entered ${identity}`;
  const asked = answered(reading.path, [entered]);
  if (reading.path.on.has(entered))
    return joined([
      asked,
      keysOfProperties(walk, part, { reading, identity, again: true }),
      keysOfArguments(walk, part.type, declaredArgumentsOf(checker, part.type), reading),
    ]);
  const inside = { ...reading, facts: [...reading.facts, entered] };
  return joined([
    asked,
    keysOfProperties(walk, part, { reading: inside, identity, again: false }),
    keysOfArguments(walk, part.type, contentOf(checker, part.type), inside),
  ]);
}

function keysOfProperties(
  walk: KeyWalk,
  part: Part,
  where: { reading: Reading; identity: string; again: boolean },
): Found {
  const { checker } = walk;
  const { reading, again } = where;
  const { at, path } = reading;
  const found: Found[] = [];
  for (const property of checker.getPropertiesOfType(checker.getApparentType(part.type))) {
    const declarations = property.declarations ?? [];
    const declaration = declarations.find(isOwn);
    if (declarations.length > 0 && declaration === undefined) continue;
    const label = `${at}${property.name}`;
    const origin = declaration ?? `${where.identity}.${property.name}`;
    if (isOptionalIn(checker, part.whole, property.name)) {
      const declared = declaredOfKey(walk, declaration, part.type);
      found.push({ keys: [{ label, declared, origin }], asked: new Map() });
    }
    const key = declaration === undefined ? undefined : `key ${idOf(walk.ids, declaration)}`;
    if (again && key !== undefined) found.push(answered(path, [key]));
    if (again && (key === undefined || path.on.has(key))) continue;
    const below = under(reading, key === undefined ? reading.facts : [...reading.facts, key]);
    found.push(optionalKeysOf(walk, checker.getTypeOfSymbol(property), `${label}.`, below));
  }
  return joined(found);
}

function keysOfArguments(walk: KeyWalk, type: ts.Type, given: Argument[], reading: Reading) {
  const { at, path } = reading;
  const read = `read ${idOf(walk.ids, type)}`;
  const asked = answered(path, [read]);
  if (path.on.has(read)) return asked;
  const below = under(reading, [...reading.facts, read]);
  return joined([
    asked,
    ...given.map(one => optionalKeysOf(walk, one.type, `${at}${one.label}.`, below)),
  ]);
}

/** The answers the path above gives to facts, each with the depth that holds it. */
function answered(path: Path, facts: string[]): Found {
  return { keys: [], asked: new Map(facts.map(fact => [fact, path.on.get(fact)])) };
}

function answersOn(path: Path, answers: ReadonlyMap<string, boolean>) {
  return [...answers].every(([fact, holds]) => path.on.has(fact) === holds);
}

/** The path below a reading, with the facts the reading adds. */
function under(reading: Reading, facts: string[]): Path {
  const { path } = reading;
  const on = new Map(path.on);
  for (const fact of facts) on.set(fact, path.depth);
  return { depth: path.depth + 1, on };
}

/** The findings in their order, each fact with the answer nearest the top of the path. */
function joined(found: Found[]): Found {
  const asked: Asked = new Map();
  for (const one of found)
    for (const [fact, depth] of one.asked) {
      const nearer = asked.has(fact) && (asked.get(fact) ?? -1) <= (depth ?? -1);
      if (nearer === false) asked.set(fact, depth);
    }
  return { keys: found.flatMap(one => one.keys), asked };
}

function isOptionalIn(checker: ts.TypeChecker, whole: ts.Type, name: string) {
  const property = checker.getPropertyOfType(checker.getApparentType(whole), name);
  return ((property?.flags ?? 0) & ts.SymbolFlags.Optional) !== 0;
}

function declaredOfKey(reader: Reader, declaration: ts.Declaration | undefined, type: ts.Type) {
  const holder = declaration ?? type.getSymbol()?.declarations?.find(isOwn);
  if (holder !== undefined) return declaredBy(reader.cwd, holder);
  return `the type ${reader.checker.typeToString(type)}`;
}

/** The type that declares a key, by its name where it has one, and its place. */
function declaredBy(cwd: string, declaration: ts.Declaration) {
  const holder = ts.findAncestor(declaration.parent, isNamedType);
  const place = `${relative(cwd, declaration.getSourceFile().fileName)}:${lineOf(declaration)}`;
  return `${holder?.name?.text ?? 'a type literal'} (${place})`;
}

function isNamedType(node: ts.Node) {
  return ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isClassLike(node);
}

function lineOf(node: ts.Node) {
  return node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
}

function publicDoorOf(typed: Typed, cwd: string, door: string) {
  const path = join(cwd, door);
  if (typed.program.getSourceFile(path) === undefined)
    throw new Error(
      `optionalparam: the option public names the door '${door}', which does not exist. Name a door of the package.`,
    );
  return handedOut(typed, cwd, door);
}

/** What a door hands out: every callable the types of its exports reach, declared in adx. */
function handedOut(typed: Typed, cwd: string, door: string) {
  const path = join(cwd, door);
  const known = doors.get(typed.program) ?? new Map<string, Door>();
  doors.set(typed.program, known);
  const found = known.get(path);
  if (found !== undefined) return found;
  const handed: Door = { callables: [], slots: new Map() };
  const source = typed.program.getSourceFile(path);
  const module = source === undefined ? undefined : typed.checker.getSymbolAtLocation(source);
  if (module === undefined) return handed;
  const walk: Walk = {
    checker: typed.checker,
    ids: new Map(),
    identities: new Map(),
    callables: new Map(),
    seen: new Set(),
    entered: new Set(),
  };
  for (const exported of typed.checker.getExportsOfModule(module)) {
    const where = `the export '${exported.name}' of the door '${door}'`;
    for (const type of typesOf(typed.checker, exported))
      walked(() => collect(walk, type), { where, type: typed.checker.typeToString(type) });
  }
  handed.callables = [...walk.callables.values()].flat();
  for (const callable of handed.callables) {
    const slots = callable.map(signature => slotsOf(typed.checker, signature));
    const most = slots.reduce((longest, one) => (one.length > longest.length ? one : longest), []);
    for (const signature of callable) handed.slots.set(signature.getDeclaration(), most);
  }
  known.set(path, handed);
  return handed;
}

/**
 * The one place that answers whether a walk ended. A walk that does not end overflows the stack of
 * Node, a RangeError: the rule cannot read the type, so it fails the run.
 */
function walked<Answer>(walk: () => Answer, start: Start): Answer {
  const { data, error } = trySync$(walk);
  if (error === null) return data;
  if (error instanceof RangeError) throw new Error(endlessOf(start), { cause: error });
  throw error;
}

function endlessOf(start: Start) {
  return `optionalparam: ${start.where} has the type '${start.type}', which the rule cannot read: its walk does not end. Give it a type that does not grow at every level.`;
}

function typesOf(checker: ts.TypeChecker, exported: ts.Symbol) {
  const symbol =
    exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
  const types: ts.Type[] = [];
  if (symbol.flags & ts.SymbolFlags.Value) types.push(checker.getTypeOfSymbol(symbol));
  if (symbol.flags & ts.SymbolFlags.Type) types.push(checker.getDeclaredTypeOfSymbol(symbol));
  return types;
}

function collect(walk: Walk, type: ts.Type) {
  for (const part of partsOf(walk.checker, type)) collectPart(walk, part.type);
}

function collectPart(walk: Walk, type: ts.Type) {
  const { checker } = walk;
  if (walk.seen.has(type)) return;
  walk.seen.add(type);
  for (const argument of declaredArgumentsOf(checker, type)) collect(walk, argument.type);
  const identity = identityOf(walk, type);
  if (walk.entered.has(identity)) return;
  walk.entered.add(identity);
  const kinds = [ts.SignatureKind.Call, ts.SignatureKind.Construct];
  const callables = kinds.map(kind =>
    checker.getSignaturesOfType(type, kind).filter(isOwnSignature),
  );
  walk.callables.set(
    type,
    callables.filter(callable => callable.length > 0),
  );
  for (const signature of callables.flat()) {
    for (const parameter of signature.getParameters())
      collect(walk, checker.getTypeOfSymbol(parameter));
    collect(walk, signature.getReturnType());
  }
  for (const property of checker.getPropertiesOfType(type)) {
    const declarations = property.declarations ?? [];
    if (declarations.some(isHidden)) continue;
    if (declarations.length > 0 && declarations.some(isOwn) === false) continue;
    collect(walk, checker.getTypeOfSymbol(property));
  }
  for (const argument of contentOf(checker, type)) collect(walk, argument.type);
}

/**
 * The one place that resolves a type before a walk asks anything of it: a union and an
 * intersection into their parts, a type parameter and another generic type into its constraint.
 * A part of an intersection keeps the intersection as its whole: TypeScript decides there whether
 * a key may be left out.
 */
function partsOf(checker: ts.TypeChecker, type: ts.Type) {
  return partsBelow(checker, { type, whole: type }, new Set());
}

function partsBelow(checker: ts.TypeChecker, part: Part, inside: ReadonlySet<ts.Type>): Part[] {
  const { type, whole } = part;
  if (inside.has(type)) return [];
  const below = new Set([...inside, type]);
  if (type.isUnion())
    return type.types.flatMap(one => partsBelow(checker, { type: one, whole: one }, below));
  if (type.isIntersection())
    return type.types.flatMap(one => partsBelow(checker, { type: one, whole }, below));
  if ((type.flags & ts.TypeFlags.Instantiable) === 0) return [part];
  const constraint = checker.getBaseConstraintOfType(type);
  if (constraint === undefined) return [];
  const next = whole === type ? constraint : whole;
  return partsBelow(checker, { type: constraint, whole: next }, below);
}

/** The one place that answers what a walk holds of a type it enters. */
function identityOf(walk: Identities, type: ts.Type) {
  return identityBelow(walk, type, new Set());
}

function identityBelow(walk: Identities, type: ts.Type, inside: ReadonlySet<ts.Type>): string {
  const known = walk.identities.get(type);
  if (known !== undefined) return known;
  if (inside.has(type)) return `^${idOf(walk.ids, type)}`;
  const identity = identityInside(walk, type, new Set([...inside, type]));
  // A type whose identity names no type it is inside leads back to none, so no stack changes it.
  if (identity.includes('^') === false) walk.identities.set(type, identity);
  return identity;
}

function identityInside(walk: Identities, type: ts.Type, below: ReadonlySet<ts.Type>) {
  const declaration = declarationOf(type);
  if (declaration === undefined) {
    const resolved =
      (type.flags & (ts.TypeFlags.UnionOrIntersection | ts.TypeFlags.Instantiable)) !== 0;
    if (resolved === false) return `${idOf(walk.ids, type)}`;
    const parts = partsOf(walk.checker, type).map(part => identityBelow(walk, part.type, below));
    return `${type.isIntersection() ? '&' : '|'}(${parts.sort().join(',')})`;
  }
  const id = idOf(walk.ids, declaration.of);
  if (isOwnSymbol(declaration.symbol)) return `${id}`;
  const given = typeArgumentsOf(walk.checker, type).map(one =>
    identityBelow(walk, one.type, below),
  );
  const keys = walk.checker
    .getPropertiesOfType(type)
    .flatMap(property => (property.declarations ?? []).filter(isOwn));
  return `${id}<${given.join(',')}>{${keys.map(key => idOf(walk.ids, key)).join(',')}}`;
}

function declarationOf(type: ts.Type) {
  if (type.aliasSymbol !== undefined) return { of: type.aliasSymbol, symbol: type.aliasSymbol };
  if (isReference(type)) return { of: type.target, symbol: type.target.getSymbol() };
  const symbol = (type.flags & ts.TypeFlags.Object) !== 0 ? type.getSymbol() : undefined;
  return symbol === undefined ? undefined : { of: symbol, symbol };
}

function idOf(ids: Map<object, number>, value: object) {
  const id = ids.get(value) ?? ids.size;
  ids.set(value, id);
  return id;
}

function declaredArgumentsOf(checker: ts.TypeChecker, type: ts.Type) {
  return isOwnSymbol(declarationOf(type)?.symbol) ? typeArgumentsOf(checker, type) : [];
}

function contentOf(checker: ts.TypeChecker, type: ts.Type): Argument[] {
  if (isReference(type) && isOwnSymbol(type.target.getSymbol()) === false)
    return referenceArgumentsOf(checker, type);
  return checker.getIndexInfosOfType(type).map(info => {
    return { type: info.type, label: `[${checker.typeToString(info.keyType)}]` };
  });
}

function typeArgumentsOf(checker: ts.TypeChecker, type: ts.Type) {
  return type.aliasSymbol === undefined
    ? referenceArgumentsOf(checker, type)
    : aliasArgumentsOf(checker, type);
}

function aliasArgumentsOf(checker: ts.TypeChecker, type: ts.Type): Argument[] {
  if (type.aliasSymbol === undefined) return [];
  const parameters = checker.getDeclaredTypeOfSymbol(type.aliasSymbol).aliasTypeArguments ?? [];
  return nameArguments(checker, parameters, type.aliasTypeArguments ?? []);
}

function referenceArgumentsOf(checker: ts.TypeChecker, type: ts.Type): Argument[] {
  if (isReference(type) === false) return [];
  const parameters = type.target.typeParameters ?? [];
  const given = checker.getTypeArguments(type);
  if (isTuple(type.target) === false) return nameArguments(checker, parameters, given);
  return given.slice(0, parameters.length).map((one, index) => ({ type: one, label: `${index}` }));
}

function nameArguments(
  checker: ts.TypeChecker,
  parameters: readonly ts.Type[],
  given: readonly ts.Type[],
) {
  return parameters.flatMap((parameter, index) => {
    const one = given[index];
    return one === undefined ? [] : [{ type: one, label: `<${checker.typeToString(parameter)}>` }];
  });
}

// A finding is reported once, however many callables or instantiations reach its declaration.
function reporterOf(context: Rule.RuleContext): Report {
  const reported = new Set<string>();
  return (node, messageId, data) => {
    const key = [node.getStart(), node.getEnd(), messageId, data['parameter'], data['key']].join(
      ':',
    );
    if (reported.has(key)) return;
    reported.add(key);
    context.report({ loc: locOf(context, node), messageId, data });
  };
}

function isPublic(open: Door[], declaration: ts.Node) {
  return open.some(door => door.slots.has(declaration));
}

// The signature of a constructor a class does not write has no declaration, which the types of
// TypeScript do not show.
function isOwnSignature(signature: ts.Signature) {
  const declaration: ts.Node | undefined = signature.getDeclaration();
  return declaration !== undefined && isOwn(declaration);
}

function isOwn(declaration: ts.Node) {
  const source = declaration.getSourceFile();
  return source.isDeclarationFile === false && source.fileName.includes('/node_modules/') === false;
}

function isHidden(declaration: ts.Declaration) {
  const name = ts.getNameOfDeclaration(declaration);
  const modifiers = ts.getCombinedModifierFlags(declaration);
  return (
    (name !== undefined && ts.isPrivateIdentifier(name)) ||
    (modifiers & ts.ModifierFlags.Private) !== 0
  );
}

function isThis(parameter: ts.ParameterDeclaration) {
  return ts.isIdentifier(parameter.name) && parameter.name.text === 'this';
}

function acceptsVoid(type: ts.Type) {
  return (type.isUnion() ? type.types : [type]).some(
    part => (part.flags & ts.TypeFlags.Void) !== 0,
  );
}

function tupleFlagsOf(type: ts.Type): readonly ts.ElementFlags[] {
  const target = isReference(type) ? type.target : undefined;
  return isTuple(target) ? target.elementFlags : [];
}

function isTuple(target: ts.Type | undefined): target is ts.TupleType {
  return target !== undefined && 'elementFlags' in target;
}

function isOwnSymbol(symbol: ts.Symbol | undefined) {
  return (symbol?.declarations ?? []).some(isOwn);
}

function nameOf(declaration: ts.SignatureDeclaration) {
  const name = declaration.name ?? nameOfHolder(declaration.parent);
  return name === undefined ? '(function)' : name.getText();
}

// A function written as a value, a callback or a constructor takes its name from what holds it.
function nameOfHolder(holder: ts.Node) {
  const named =
    ts.isVariableDeclaration(holder) ||
    ts.isParameter(holder) ||
    ts.isClassLike(holder) ||
    ts.isPropertySignature(holder) ||
    ts.isPropertyDeclaration(holder) ||
    ts.isPropertyAssignment(holder);
  return named ? holder.name : undefined;
}

function nameOfParameter(parameter: ts.ParameterDeclaration) {
  return parameter.name.getText();
}

function doorOf(context: Rule.RuleContext) {
  const [directory, ...below] = relative(context.cwd, context.filename).split('/');
  return below.length === 0 ? 'index.ts' : `${directory}/index.ts`;
}

function optionsOf(context: Rule.RuleContext): Options {
  const [options]: unknown[] = context.options;
  if (isOptions(options)) return options;
  throw new Error('optionalparam takes { public: string[] }, the doors of the package');
}

function isOptions(value: unknown): value is Options {
  if (typeof value !== 'object' || value === null || 'public' in value === false) return false;
  return Array.isArray(value.public) && value.public.every(one => typeof one === 'string');
}
