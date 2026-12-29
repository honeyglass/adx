import type { Rule } from 'eslint';
import ts from 'typescript';
import { locOf, typedOf, type Node } from './typed.ts';

type List = {
  /** The texts or numbers of the list. */
  words: ts.Type[];
  /** The values of another kind beside them. */
  others: ts.Type[];
};
type Reader = { checker: ts.TypeChecker; report: Report };
type Report = (node: ts.Node, messageId: string, data: Record<string, string>) => void;
// A member of a list as it is, or a text it became: made of it, or taken as one by a parameter.
type Value = { list: List; is: 'member' | 'text' };
type Decision = { node: ts.Node; messageId: 'compared' | 'subset' | 'text' | 'partial' };
type Called = {
  callee: ts.Expression;
  name: string | undefined;
  holder: ts.Expression | undefined;
  given: readonly ts.Expression[];
  signature: ts.Signature | undefined;
};

const LEAST = 3;
const WORD = ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral;
const ABSENT = ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void;
const TEXT = ts.TypeFlags.String | ts.TypeFlags.TemplateLiteral | ts.TypeFlags.StringMapping;
const OPEN = TEXT | ts.TypeFlags.Number | ts.TypeFlags.Any | ts.TypeFlags.Unknown;

const COMPARES = new Set([
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
]);
const MAKES = new Set([
  ts.SyntaxKind.PlusToken,
  ts.SyntaxKind.MinusToken,
  ts.SyntaxKind.AsteriskToken,
  ts.SyntaxKind.AsteriskAsteriskToken,
  ts.SyntaxKind.SlashToken,
  ts.SyntaxKind.PercentToken,
  ts.SyntaxKind.TildeToken,
]);
const TESTS_LEFT = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
]);
const PASSES_ON = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.CommaToken,
]);
const PASSES_LEFT = new Set([
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
]);
const ASSIGNS = new Set([
  ts.SyntaxKind.EqualsToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
]);

// The questions of the platform that take a member as their first argument. A library's function
// that is not named here is let through, since no type says whether it decides by what it takes.
const HOLDS = new Set(['includes', 'has', 'indexOf', 'lastIndexOf']);
const SUBSET = new Set([...HOLDS, 'get', 'test', 'exec', 'startsWith', 'endsWith']);
// The questions that take a member as a key, each with the place of that argument.
const KEY = new Map([
  ['hasOwn', 1],
  ['has', 1],
  ['hasOwnProperty', 0],
  ['propertyIsEnumerable', 0],
]);
// The questions that take a function as their first argument and test what it answers for truth.
const TESTS = new Set([
  'filter',
  'find',
  'findIndex',
  'findLast',
  'findLastIndex',
  'some',
  'every',
]);

export default {
  meta: {
    type: 'problem',
    docs: { description: 'A closed list of three or more members is read whole.' },
    messages: {
      compared: "'{{text}}' reads one part of {{count}} members ({{members}}). {{form}}",
      subset: "'{{text}}' asks a subset of {{count}} members ({{members}}). {{form}}",
      text: "'{{text}}' decides by a member of {{count}} members ({{members}}) read as a text. {{form}}",
      partial:
        "'{{text}}' looks a member of {{count}} members ({{members}}) up in a table that does not hold every member. {{form}}",
      narrowed:
        "'{{text}}' hands a part of {{count}} members ({{members}}) on, so the part becomes a type of its own. Hand the whole list on, or hand on what its owner answers.",
      widened:
        "'{{text}}' hands a member of {{count}} members ({{members}}) to '{{callee}}' as a text, and '{{callee}}' decides by it. Hand the list over as its type, or ask the owner of the list.",
    },
    schema: [],
  },
  create: context => {
    const { checker, tsNodeOf } = typedOf(context, 'closedlist');
    return {
      Program: (node: Node) =>
        readNode({ checker, report: reporterOf(context) }, tsNodeOf(node).getSourceFile()),
    };
  },
} satisfies Rule.RuleModule;

function readNode(reader: Reader, node: ts.Node) {
  // The parts first: where a text made of a member decides, the member is what the place reads.
  ts.forEachChild(node, child => readNode(reader, child));
  if (ts.isCallExpression(node)) readQuestion(reader, node);
  if (ts.isExpression(node)) {
    readValue(reader, node);
    readPart(reader, node);
    readFunction(reader, node);
    readAnswer(reader, node);
  }
}

/** Refuses values of a list that are asked for some of its members. */
function readQuestion({ checker, report }: Reader, node: ts.CallExpression) {
  const { name, given, signature, holder } = calledBy(checker, node);
  const [asked] = given;
  const [parameter] = signature?.getParameters() ?? [];
  if (name === undefined || HOLDS.has(name) === false) return;
  if (asked === undefined || holder === undefined || parameter === undefined) return;
  if (isLibrary(declarationOf(signature)) === false) return;
  const list = listOfType(checker, checker.getTypeOfSymbol(parameter));
  const words = wordsOf(checker, checker.getTypeAtLocation(asked));
  if (list === undefined || words.length === 0 || holdsAll(words, list.words)) return;
  report(node, 'subset', { ...dataOf(checker, list), form: formOf(list, 'subset') });
}

function readValue(reader: Reader, node: ts.Expression) {
  const { checker, report } = reader;
  const list = listOf(checker, node);
  if (list === undefined) return;
  const decision = decisionOf(checker, node, { list, is: 'member' });
  if (decision !== undefined) {
    const { node: at, messageId } = decision;
    return report(at, messageId, { ...dataOf(checker, list), form: formOf(list, messageId) });
  }
  const hidden = hiddenIn(checker, node);
  const value = hidden === undefined ? outerOf(node) : outermostOf(hidden);
  const call = callHolding(value);
  if (call === undefined) return;
  const called = calledBy(checker, call);
  const index = called.given.indexOf(value);
  if (index === -1 || decidesAsText(checker, called.signature, { index, list }) === false) return;
  report(value, 'widened', { ...dataOf(checker, list), callee: called.callee.getText() });
}

/** Refuses a function handed over where a member is taken, when it decides by it as a text. */
function readFunction({ checker, report }: Reader, node: ts.Expression) {
  const isHanded = isCallee(node) === false && isWrapper(node) === false;
  const taken = isHanded ? checker.getContextualType(node) : undefined;
  const [wanted] = taken === undefined ? [] : checker.getNonNullableType(taken).getCallSignatures();
  if (wanted === undefined) return;
  const [signature] = checker.getTypeAtLocation(node).getCallSignatures();
  for (const [index, parameter] of wanted.getParameters().entries()) {
    const list = listOfType(checker, checker.getTypeOfSymbol(parameter));
    if (list === undefined) continue;
    const data = dataOf(checker, list);
    if (decidesAsText(checker, signature, { index, list }))
      report(node, 'widened', { ...data, callee: node.getText() });
    const asks = isLibrary(declarationOf(signature)) && SUBSET.has(memberOf(node)?.name ?? '');
    if (asks && index === 0) report(node, 'subset', { ...data, form: formOf(list, 'subset') });
    if (isBoolean(node, signature) && list.words.some(isFalsy))
      report(node, 'compared', { ...data, form: formOf(list, 'compared') });
  }
}

/** Refuses a function handed over by its name to a question that tests the member it answers. */
function readAnswer({ checker, report }: Reader, node: ts.Expression) {
  const isNamed = isWrapper(node) === false && isWrittenInPlace(node) === false;
  if (isNamed === false || isAnswerTested(checker, node) === false) return;
  const answer = checker.getTypeAtLocation(node).getCallSignatures()[0]?.getReturnType();
  if (answer === undefined) return;
  const [wanted] = checker.getContextualType(node)?.getCallSignatures() ?? [];
  const [taken] = wanted?.getParameters() ?? [];
  // A function that answers its type parameter can only answer what it takes.
  const passes = isParameter(answer) && taken !== undefined;
  const list = passes
    ? listOfType(checker, checker.getTypeOfSymbol(taken))
    : listOfType(checker, answer);
  if (list?.words.some(isFalsy) !== true) return;
  report(node, 'compared', { ...dataOf(checker, list), form: formOf(list, 'compared') });
}

/**
 * Refuses a value of a list, narrowed to a part of its members, where it is handed on and the
 * whole list is not taken: there the part becomes a list of its own.
 */
function readPart({ checker, report }: Reader, node: ts.Expression) {
  const holds = ts.isIdentifier(node) || isAccess(node);
  const value = holds ? handedOn(node) : undefined;
  if (value === undefined) return;
  const declared = declaredTypeOf(checker, node);
  const list = declared === undefined ? undefined : listOfType(checker, declared);
  if (list === undefined) return;
  const left = wordsOf(checker, checker.getTypeAtLocation(node));
  if (left.length < 2 || left.length >= list.words.length) return;
  if (takesWhole(checker, node, { value, list })) return;
  report(node, 'narrowed', dataOf(checker, list));
}

/** The type a value was declared with, before the code around it made it smaller. */
function declaredTypeOf(checker: ts.TypeChecker, node: ts.Expression) {
  const symbol = symbolOf(checker, node);
  if (symbol !== undefined) return checker.getTypeOfSymbol(symbol);
  if (ts.isElementAccessExpression(node) === false) return undefined;
  const holder = checker.getTypeAtLocation(node.expression);
  return holder.getNumberIndexType() ?? holder.getStringIndexType();
}

function symbolOf(checker: ts.TypeChecker, node: ts.Expression) {
  if (ts.isShorthandPropertyAssignment(node.parent))
    return checker.getShorthandAssignmentValueSymbol(node.parent);
  if (ts.isPropertyAccessExpression(node)) return checker.getSymbolAtLocation(node.name);
  if (ts.isElementAccessExpression(node) === false) return checker.getSymbolAtLocation(node);
  const key = node.argumentExpression;
  return ts.isLiteralExpression(key) ? checker.getSymbolAtLocation(key) : undefined;
}

function takesWhole(
  checker: ts.TypeChecker,
  node: ts.Expression,
  { value, list }: { value: ts.Expression; list: List },
) {
  const taken = [checker.getContextualType(node), limitAt(checker, value)];
  return taken.some(type => {
    if (type === undefined || isParameter(type)) return false;
    const parts = partsOf(checker, type);
    const words = wordsOf(checker, type);
    return parts.some(isOpen) || (words.length > 0 && holdsAll(words, list.words));
  });
}

function limitAt(checker: ts.TypeChecker, value: ts.Expression) {
  const call = callHolding(value);
  if (call === undefined) return undefined;
  const { given, signature } = calledBy(checker, call);
  const parameter = declarationOf(signature)?.parameters[given.indexOf(value)];
  if (parameter === undefined) return undefined;
  const type = checker.getTypeAtLocation(parameter);
  return isParameter(type) ? checker.getBaseConstraintOfType(type) : undefined;
}

function handedOn(node: ts.Expression): ts.Expression | undefined {
  const value = outerOf(node);
  const { parent } = value;
  const assigns = ts.isBinaryExpression(parent) && ASSIGNS.has(parent.operatorToken.kind);
  if (assigns && parent.right === value) return value;
  const passed = passedTo(value);
  if (passed !== undefined) return handedOn(passed);
  if (ts.isShorthandPropertyAssignment(parent))
    return parent.name === value && isTarget(parent.parent) === false ? value : undefined;
  if (ts.isArrayLiteralExpression(parent)) return isTarget(parent) ? undefined : value;
  if (ts.isPropertyAssignment(parent) && isTarget(parent.parent)) return undefined;
  const isValue =
    (hasInitializer(parent) && parent.initializer === value) ||
    (ts.isArrowFunction(parent) && parent.body === value) ||
    ts.isReturnStatement(parent) ||
    ts.isYieldExpression(parent) ||
    callHolding(value) !== undefined;
  return isValue ? value : undefined;
}

function isJoined(node: ts.Expression) {
  return ts.isBinaryExpression(node) && TESTS_LEFT.has(node.operatorToken.kind);
}

function passedTo(value: ts.Expression): ts.Expression | undefined {
  const { parent } = value;
  if (ts.isAwaitExpression(parent)) return parent;
  if (ts.isConditionalExpression(parent)) return parent.condition === value ? undefined : parent;
  if (ts.isBinaryExpression(parent) === false) return undefined;
  const operator = parent.operatorToken.kind;
  const passes =
    parent.right === value
      ? PASSES_ON.has(operator) || ASSIGNS.has(operator)
      : PASSES_LEFT.has(operator);
  return passes ? parent : undefined;
}

/** The expression around a member whose type is any text, so it no longer names the member. */
function hiddenIn(checker: ts.TypeChecker, node: ts.Expression) {
  const passed = passedTo(outerOf(node));
  if (passed === undefined) return undefined;
  const parts = partsOf(checker, checker.getTypeAtLocation(passed));
  return parts.some(isOpen) && listOf(checker, passed) === undefined ? passed : undefined;
}

function outermostOf(node: ts.Expression): ts.Expression {
  const at = outerOf(node);
  const passed = passedTo(at);
  return passed === undefined ? at : outermostOf(passed);
}

function decisionOf(
  checker: ts.TypeChecker,
  node: ts.Expression,
  value: Value,
): Decision | undefined {
  const at = outerOf(node);
  const { parent } = at;
  // What `&&` and `||` join is tested by its sides, and each side is read on its own.
  const joined = isJoined(innerOf(at));
  if (joined === false && value.list.words.some(isFalsy) && isTested(checker, at))
    return { node: at, messageId: value.is === 'text' ? 'text' : 'compared' };
  // A member is read again at the outer expression, by its type, until any text beside it hides it.
  const passed = value.is === 'text' ? passedTo(at) : hiddenIn(checker, at);
  if (passed !== undefined) return decisionOf(checker, passed, { list: value.list, is: 'text' });
  if (ts.isBinaryExpression(parent)) return decisionOfOperator(checker, parent, { at, value });
  if (ts.isPrefixUnaryExpression(parent) && MAKES.has(parent.operator))
    return madeInto(checker, parent, value);
  if (ts.isTemplateSpan(parent)) return madeInto(checker, parent.parent, value);
  if (ts.isSwitchStatement(parent))
    return value.is === 'text' ? { node: at, messageId: 'text' } : undefined;
  if (ts.isCaseClause(parent))
    return compared(checker, value, { node: at, other: parent.parent.parent.expression });
  if (ts.isComputedPropertyName(parent)) return decisionOfPattern(checker, parent, { at, value });
  if (ts.isElementAccessExpression(parent) && parent.argumentExpression === at) {
    if (ts.isDeleteExpression(outerOf(parent).parent) || isTarget(parent)) return undefined;
    const table = checker.getTypeAtLocation(parent.expression);
    return lookedUp(checker, value, { node: parent, table });
  }
  if (isAccess(parent) && parent.expression === at) return decisionOfAccess(checker, parent, value);
  const asked = ts.isArrayLiteralExpression(parent)
    ? decisionOfElement(checker, parent, value)
    : undefined;
  return asked ?? decisionOfCall(checker, at, value);
}

function decisionOfOperator(
  checker: ts.TypeChecker,
  node: ts.BinaryExpression,
  { at, value }: { at: ts.Node; value: Value },
): Decision | undefined {
  const operator = node.operatorToken.kind;
  if (COMPARES.has(operator))
    return compared(checker, value, { node, other: node.left === at ? node.right : node.left });
  if (operator === ts.SyntaxKind.InKeyword && node.left === at) return { node, messageId: 'text' };
  return MAKES.has(operator) ? madeInto(checker, node, value) : undefined;
}

function decisionOfPattern(
  checker: ts.TypeChecker,
  key: ts.ComputedPropertyName,
  { at, value }: { at: ts.Node; value: Value },
) {
  const entry = key.parent;
  if (ts.isBindingElement(entry))
    return lookedUp(checker, value, { node: at, table: checker.getTypeAtLocation(entry.parent) });
  const pattern = entry.parent;
  if (ts.isObjectLiteralExpression(pattern) === false || isTarget(pattern) === false)
    return undefined;
  const { parent } = outerOf(pattern);
  // A pattern inside another one names no value of its own, so its table is read as a part.
  const table = ts.isBinaryExpression(parent) ? checker.getTypeAtLocation(parent.right) : undefined;
  return lookedUp(checker, value, { node: at, table });
}

function decisionOfAccess(
  checker: ts.TypeChecker,
  node: ts.AccessExpression,
  value: Value,
): Decision | undefined {
  const call = callOf(node);
  if (call === undefined) return madeInto(checker, node, value);
  if (answersText(checker, call)) return madeInto(checker, call, value);
  return { node: call, messageId: 'text' };
}

function decisionOfElement(
  checker: ts.TypeChecker,
  elements: ts.ArrayLiteralExpression,
  value: Value,
): Decision | undefined {
  const list = outerOf(elements);
  const { parent } = list;
  const call = isAccess(parent) && parent.expression === list ? callOf(parent) : undefined;
  if (call === undefined) return undefined;
  const { name, given, signature } = calledBy(checker, call);
  const declaration = declarationOf(signature);
  if (isLibrary(declaration) === false) return undefined;
  const [asked] = given;
  if (asked !== undefined && HOLDS.has(name ?? '')) {
    const held = checker.getTypeAtLocation(elements).getNumberIndexType();
    const types = [checker.getTypeAtLocation(asked), ...(held === undefined ? [] : [held])];
    const open = types.some(type => partsOf(checker, type).some(isOpen));
    return open ? { node: call, messageId: 'text' } : undefined;
  }
  // By the declared answer: `at` answers an element, which is the member itself and no made text.
  const answer = declaration?.type;
  const makes = answer !== undefined && isText(checker.getTypeAtLocation(answer));
  return makes ? madeInto(checker, call, value) : undefined;
}

function decisionOfCall(
  checker: ts.TypeChecker,
  at: ts.Expression,
  value: Value,
): Decision | undefined {
  const node = callHolding(at);
  if (node === undefined) return undefined;
  const { name, holder, given, signature } = calledBy(checker, node);
  const index = given.indexOf(at);
  if (index === -1 || isLibrary(declarationOf(signature)) === false) return undefined;
  const other = given[1 - index];
  if (name === 'is' && other !== undefined) return compared(checker, value, { node, other });
  if (name === 'get' && index === 1 && given[0] !== undefined)
    return lookedUp(checker, value, { node, table: checker.getTypeAtLocation(given[0]) });
  if (KEY.get(name ?? '') === index) return { node, messageId: 'text' };
  if (SUBSET.has(name ?? '') && index === 0) {
    if (value.is === 'text') return { node, messageId: 'text' };
    const whole = holder !== undefined && isWholeTuple(checker, holder, value.list);
    return whole ? undefined : { node, messageId: 'subset' };
  }
  return answersText(checker, node) ? madeInto(checker, node, value) : undefined;
}

function madeInto(
  checker: ts.TypeChecker,
  node: ts.Expression,
  value: Value,
): Decision | undefined {
  const at = outerOf(node);
  if (isTested(checker, at)) return { node: at, messageId: 'text' };
  const passed = passedTo(at);
  if (passed !== undefined) return madeInto(checker, passed, value);
  return decisionOf(checker, node, { list: value.list, is: 'text' });
}

function compared(
  checker: ts.TypeChecker,
  { list, is }: Value,
  { node, other }: { node: ts.Node; other: ts.Expression },
): Decision | undefined {
  const parts = partsOf(checker, checker.getTypeAtLocation(other));
  if (parts.length === 0) return undefined;
  if (is === 'text' || parts.some(isOpen)) return { node, messageId: 'text' };
  const words = parts.flatMap(part => wordOf(part) ?? []);
  if (words.length === 0 || holdsAll(words, list.words)) return undefined;
  return { node, messageId: 'compared' };
}

function lookedUp(
  checker: ts.TypeChecker,
  { list, is }: Value,
  { node, table }: { node: ts.Node; table: ts.Type | undefined },
): Decision | undefined {
  if (is === 'text') return { node, messageId: 'text' };
  const whole = table !== undefined && list.words.every(word => holdsKey(checker, table, word));
  return whole ? undefined : { node, messageId: 'partial' };
}

function holdsKey(checker: ts.TypeChecker, table: ts.Type, word: ts.Type) {
  const property = checker.getPropertyOfType(checker.getApparentType(table), `${valueOf(word)}`);
  return property !== undefined && (property.flags & ts.SymbolFlags.Optional) === 0;
}

function isWholeTuple(checker: ts.TypeChecker, holder: ts.Expression, list: List) {
  const type = checker.getTypeAtLocation(holder);
  if (checker.isTupleType(type) === false) return false;
  const elements = checker.getPropertiesOfType(type).filter(({ name }) => /^\d+$/.test(name));
  // An element that may be one of several members proves none of them.
  const words = elements.flatMap(element => {
    const held = wordsOf(checker, checker.getTypeOfSymbol(element));
    return held.length === 1 ? held : [];
  });
  return holdsAll(words, list.words);
}

/** Whether the function a signature belongs to decides by a parameter it takes as a text. */
function decidesAsText(
  checker: ts.TypeChecker,
  signature: ts.Signature | undefined,
  { index, list }: { index: number; list: List },
) {
  const declaration = declarationOf(signature);
  if (declaration === undefined || isLibrary(declaration)) return false;
  const taken = parameterAt(declaration, index);
  if (taken === undefined || takesText(checker, taken) === false) return false;
  const body = implementationOf(checker, declaration);
  const parameter = body === undefined ? undefined : parameterAt(body, index);
  // A function whose body the rule cannot read may decide by the text, so it is refused.
  if (body === undefined || parameter === undefined) return true;
  return decidesBy(checker, body, { name: parameter.name, list, rest: isRest(parameter) });
}

function decidesBy(
  checker: ts.TypeChecker,
  scope: ts.Node,
  { name, list, rest }: { name: ts.BindingName; list: List; rest: boolean },
): boolean {
  if (ts.isIdentifier(name) === false) return true;
  const symbol = checker.getSymbolAtLocation(name);
  const uses = usesOf(checker, scope, symbol).filter(use => use !== name);
  if (rest) return uses.some(use => decidesByOne(checker, use, list));
  return uses.some(use => decisionOf(checker, use, { list, is: 'text' }) !== undefined);
}

function decidesByOne(checker: ts.TypeChecker, use: ts.Expression, list: List): boolean {
  const at = outerOf(use);
  const { parent } = at;
  if (ts.isSpreadElement(parent) && ts.isArrayLiteralExpression(parent.parent))
    return decidesByOne(checker, parent.parent, list);
  const passed = passedTo(at);
  if (passed !== undefined) return decidesByOne(checker, passed, list);
  if (ts.isForOfStatement(parent) && ts.isVariableDeclarationList(parent.initializer))
    return parent.initializer.declarations.some(({ name }) =>
      decidesBy(checker, parent.statement, { name, list, rest: false }),
    );
  if (ts.isVariableDeclaration(parent)) return ts.isIdentifier(parent.name) === false;
  if (isAccess(parent) === false || parent.expression !== at) return false;
  const call = callOf(parent);
  if (call !== undefined) return decidesByCall(checker, call, list);
  if (memberOf(parent)?.name === 'length') return false;
  return decisionOf(checker, parent, { list, is: 'text' }) !== undefined;
}

function decidesByCall(checker: ts.TypeChecker, call: ts.CallExpression, list: List) {
  const { name, given, signature } = calledBy(checker, call);
  if (HOLDS.has(name ?? '')) return true;
  const asks = given.filter(isWrittenInPlace).some(({ parameters: [parameter], body }) => {
    if (parameter === undefined) return false;
    return decidesBy(checker, body, { name: parameter.name, list, rest: false });
  });
  const declared = declarationOf(signature)?.type;
  if (asks || declared === undefined) return asks;
  if (checker.isArrayType(checker.getTypeAtLocation(call)))
    return decidesByOne(checker, call, list);
  const text: Value = { list, is: 'text' };
  if (isText(checker.getTypeAtLocation(declared)))
    return madeInto(checker, call, text) !== undefined;
  // A number such as the answer of `push` is no entry; an entry has the type parameter of the list.
  const isEntry = hasTypeParameter(checker, declared);
  return isEntry && decisionOf(checker, call, text) !== undefined;
}

function hasTypeParameter(checker: ts.TypeChecker, node: ts.Node): boolean {
  const symbol = ts.isIdentifier(node) ? checker.getSymbolAtLocation(node) : undefined;
  if (symbol !== undefined && (symbol.flags & ts.SymbolFlags.TypeParameter) !== 0) return true;
  return ts.forEachChild(node, child => hasTypeParameter(checker, child)) === true;
}

function usesOf(
  checker: ts.TypeChecker,
  scope: ts.Node,
  symbol: ts.Symbol | undefined,
): ts.Identifier[] {
  const own = ts.isIdentifier(scope) && checker.getSymbolAtLocation(scope) === symbol;
  const uses = own ? [scope] : [];
  ts.forEachChild(scope, child => {
    uses.push(...usesOf(checker, child, symbol));
  });
  return uses;
}

function implementationOf(checker: ts.TypeChecker, declaration: ts.SignatureDeclaration) {
  const symbol = declaration.name && checker.getSymbolAtLocation(declaration.name);
  const constructors = ts.isConstructorDeclaration(declaration)
    ? declaration.parent.members.filter(ts.isConstructorDeclaration)
    : [];
  return [declaration, ...constructors, ...(symbol?.declarations ?? [])].find(
    one => ts.isFunctionLike(one) && 'body' in one && one.body !== undefined,
  );
}

function parameterAt(declaration: ts.Node, index: number) {
  if (ts.isFunctionLike(declaration) === false) return undefined;
  const parameters = declaration.parameters.filter(
    ({ name }) => (ts.isIdentifier(name) && name.text === 'this') === false,
  );
  const last = parameters.at(-1);
  return parameters[index] ?? (last !== undefined && isRest(last) ? last : undefined);
}

function takesText(checker: ts.TypeChecker, parameter: ts.ParameterDeclaration) {
  const type = checker.getTypeAtLocation(parameter);
  const [held] = isRest(parameter) ? checker.getIndexInfosOfType(type) : [];
  return partsOf(checker, held?.type ?? type).some(isOpen);
}

function isRest(parameter: ts.ParameterDeclaration) {
  return parameter.dotDotDotToken !== undefined;
}

/** What a call calls, with what it gives, also through `call` and `apply`. */
function calledBy(checker: ts.TypeChecker, node: ts.CallExpression | ts.NewExpression): Called {
  const callee = innerOf(node.expression);
  const given = node.arguments ?? [];
  const member = memberOf(callee);
  const signature = checker.getResolvedSignature(node);
  const through = member?.name === 'call' || member?.name === 'apply' ? member.holder : undefined;
  if (through === undefined || isLibrary(declarationOf(signature)) === false)
    return { callee, name: member?.name, holder: member?.holder, given, signature };
  const [holder, first] = given;
  const list = first !== undefined && ts.isArrayLiteralExpression(first) ? first.elements : [];
  return {
    callee: through,
    name: memberOf(through)?.name,
    holder,
    given: member?.name === 'call' ? given.slice(1) : list,
    signature: checker.getTypeAtLocation(through).getCallSignatures()[0],
  };
}

function memberOf(node: ts.Expression) {
  if (ts.isPropertyAccessExpression(node)) return { name: node.name.text, holder: node.expression };
  if (ts.isElementAccessExpression(node) === false) return undefined;
  const { argumentExpression: key, expression: holder } = node;
  return ts.isStringLiteralLike(key) ? { name: key.text, holder } : undefined;
}

/** The call a value is an argument of, also in the list `apply` takes. */
function callHolding(value: ts.Expression) {
  const holder = ts.isArrayLiteralExpression(value.parent) ? outerOf(value.parent) : value;
  const { parent } = holder;
  if (ts.isCallExpression(parent) === false && ts.isNewExpression(parent) === false)
    return undefined;
  const applied = memberOf(innerOf(parent.expression))?.name === 'apply';
  if (holder !== value && applied === false) return undefined;
  return parent.arguments?.includes(holder) === true ? parent : undefined;
}

function callOf(access: ts.Expression) {
  const callee = outerOf(access);
  const { parent } = callee;
  return ts.isCallExpression(parent) && parent.expression === callee ? parent : undefined;
}

function isCallee(node: ts.Expression) {
  const at = outerOf(node);
  return ts.isCallOrNewExpression(at.parent) && at.parent.expression === at;
}

function answersText(checker: ts.TypeChecker, node: ts.Expression) {
  const parts = partsOf(checker, checker.getTypeAtLocation(node));
  return parts.some(part => (part.flags & (TEXT | ts.TypeFlags.StringLiteral)) !== 0);
}

function isTested(checker: ts.TypeChecker, at: ts.Expression): boolean {
  const { parent } = at;
  if (ts.isIfStatement(parent) || ts.isWhileStatement(parent) || ts.isDoStatement(parent))
    return parent.expression === at;
  if (ts.isConditionalExpression(parent) || ts.isForStatement(parent))
    return parent.condition === at;
  if (ts.isPrefixUnaryExpression(parent)) return parent.operator === ts.SyntaxKind.ExclamationToken;
  if (ts.isBinaryExpression(parent) && TESTS_LEFT.has(parent.operatorToken.kind))
    return parent.left === at || isTested(checker, outerOf(parent));
  const answering = functionAnswering(at);
  if (answering !== undefined) return isAnswerTested(checker, answering);
  if (ts.isCallExpression(parent) === false || parent.arguments[0] !== at) return false;
  const { callee, signature } = calledBy(checker, parent);
  return isBoolean(callee, signature);
}

function isAnswerTested(checker: ts.TypeChecker, node: ts.Expression) {
  const at = outerOf(node);
  const call = callHolding(at);
  if (call === undefined) return false;
  const { name, given, signature } = calledBy(checker, call);
  return TESTS.has(name ?? '') && given[0] === at && isLibrary(declarationOf(signature));
}

function functionAnswering({ parent }: ts.Expression) {
  if (ts.isArrowFunction(parent)) return parent;
  const answering = ts.isReturnStatement(parent)
    ? ts.findAncestor(parent, ts.isFunctionLike)
    : undefined;
  return answering !== undefined && isWrittenInPlace(answering) ? answering : undefined;
}

function isWrittenInPlace(node: ts.Node) {
  return ts.isArrowFunction(node) || ts.isFunctionExpression(node);
}

function isBoolean(callee: ts.Expression, signature: ts.Signature | undefined) {
  return callee.getText() === 'Boolean' && isLibrary(declarationOf(signature));
}

function isTarget(node: ts.Expression): boolean {
  const at = outerOf(node);
  const { parent } = at;
  if (ts.isBinaryExpression(parent))
    return parent.operatorToken.kind === ts.SyntaxKind.EqualsToken && parent.left === at;
  if (ts.isForOfStatement(parent)) return parent.initializer === at;
  if (ts.isPropertyAssignment(parent)) return parent.initializer === at && isTarget(parent.parent);
  return ts.isArrayLiteralExpression(parent) && isTarget(parent);
}

function outerOf(node: ts.Expression): ts.Expression {
  return isWrapper(node.parent) ? outerOf(node.parent) : node;
}

function innerOf(node: ts.Expression): ts.Expression {
  return isWrapper(node) ? innerOf(node.expression) : node;
}

function isWrapper(node: ts.Node) {
  return (
    ts.isParenthesizedExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isAssertionExpression(node)
  );
}

function isAccess(node: ts.Node) {
  return ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node);
}

function hasInitializer(node: ts.Node) {
  return (
    ts.isVariableDeclaration(node) ||
    ts.isParameter(node) ||
    ts.isPropertyDeclaration(node) ||
    ts.isPropertyAssignment(node) ||
    ts.isBindingElement(node)
  );
}

function listOf(checker: ts.TypeChecker, node: ts.Expression) {
  // The words of a `typeof` are the language's list where they are read in place; kept or passed on
  // first, they are a list as any other.
  if (ts.isTypeOfExpression(innerOf(node))) return undefined;
  return listOfType(checker, checker.getTypeAtLocation(node));
}

function listOfType(checker: ts.TypeChecker, type: ts.Type): List | undefined {
  const parts = partsOf(checker, type);
  const words = parts.filter(part => wordOf(part) !== undefined);
  const others = parts.filter(part => wordOf(part) === undefined);
  const least = others.length === 0 ? LEAST : 2;
  if (words.length < least || parts.length < LEAST || others.some(isText)) return undefined;
  return { words, others };
}

/** The types a value may have where it is not absent, a type parameter by its limit. */
function partsOf(checker: ts.TypeChecker, type: ts.Type) {
  const generic = (type.flags & ts.TypeFlags.Instantiable) !== 0;
  const whole = generic ? (checker.getBaseConstraintOfType(type) ?? type) : type;
  const parts = whole.isUnion() ? whole.types : [whole];
  return parts.filter(part => (part.flags & (ABSENT | ts.TypeFlags.Never)) === 0);
}

function wordsOf(checker: ts.TypeChecker, type: ts.Type) {
  return partsOf(checker, type).flatMap(part => wordOf(part) ?? []);
}

/** The text or number a type is, also behind a brand. */
function wordOf(type: ts.Type): ts.Type | undefined {
  if (type.isIntersection()) return type.types.find(part => wordOf(part) !== undefined);
  return (type.flags & WORD) === 0 ? undefined : type;
}

function isText(type: ts.Type): boolean {
  if (type.isIntersection()) return wordOf(type) === undefined && type.types.some(isText);
  return (type.flags & TEXT) !== 0;
}

/** Whether a type takes any text or any number, so it names no member. */
function isOpen(type: ts.Type): boolean {
  if (type.isIntersection()) return wordOf(type) === undefined && type.types.some(isOpen);
  return (type.flags & OPEN) !== 0 || isParameter(type);
}

function isParameter(type: ts.Type) {
  return (type.flags & ts.TypeFlags.TypeParameter) !== 0;
}

function holdsAll(words: ts.Type[], all: ts.Type[]) {
  const held = new Set(words.map(valueOf));
  return all.every(word => held.has(valueOf(word)));
}

function valueOf(type: ts.Type) {
  const word = wordOf(type);
  const isWord = word !== undefined && (word.isStringLiteral() || word.isNumberLiteral());
  return isWord ? word.value : undefined;
}

function isFalsy(word: ts.Type) {
  const value = valueOf(word);
  return value === 0 || value === '';
}

// The signature of a constructor a class does not write has no declaration, which the types of
// TypeScript do not show.
function declarationOf(signature: ts.Signature | undefined): ts.SignatureDeclaration | undefined {
  return signature?.getDeclaration();
}

function isLibrary(declaration: ts.Node | undefined) {
  const source = declaration?.getSourceFile();
  if (source === undefined) return false;
  return source.isDeclarationFile || source.fileName.includes('/node_modules/');
}

function dataOf(checker: ts.TypeChecker, list: List) {
  const members = [...list.words, ...list.others].map(member => checker.typeToString(member));
  return { count: `${members.length}`, members: members.join(', ') };
}

/** The way out a message names: the form that reads the list whole. */
function formOf({ others }: List, messageId: Decision['messageId']) {
  if (others.length > 0)
    return 'Name each text in a switch; its default holds the values that are no text.';
  if (messageId === 'partial')
    return 'Key the table by the list, so a new member does not compile without its entry.';
  return 'Name each member in a switch without default, look it up in a table keyed by the list, or ask the owner of the list.';
}

// One place of the code decides once, however many values meet there.
function reporterOf(context: Rule.RuleContext): Report {
  const reported = new Set<string>();
  return (node, messageId, data) => {
    const place = `${node.getStart()}:${node.getEnd()}`;
    if (reported.has(place)) return;
    reported.add(place);
    context.report({
      loc: locOf(context, node),
      messageId,
      data: { text: node.getText(), ...data },
    });
  };
}
