import ts from 'typescript-api';
import { isTesting } from './structure.ts';

const SERVER_SOURCE = /^apps\/server\/src\/.+\.ts$/;

export type ScopedReadException = {
  reason: string;
  calls: readonly string[];
};

export const SCOPED_READ_EXCEPTIONS: ReadonlyMap<string, ScopedReadException> = new Map([
  [
    'apps/server/src/actors/mcp/routes.ts',
    {
      reason: 'an entry gate: every tool runs its own route, which applies the scope',
      calls: ["ctx.authorize('posts:read', { workspaceId })"],
    },
  ],
  [
    'apps/server/src/actors/standing-approvals/revoke.ts',
    {
      reason:
        'an entry gate: mayRevoke then needs the granter, the sponsor or posts:cancel on the channel',
      calls: ["ctx.authorize('channels:read', { workspaceId })"],
    },
  ],
  [
    'apps/server/src/records/analytics/post-metrics.ts',
    {
      reason: 'postResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('analytics:read', await postResource(trx, workspaceId, postId))"],
    },
  ],
  [
    'apps/server/src/records/short-links/post-links.ts',
    {
      reason: 'postResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('posts:read', await postResource(trx, workspaceId, postId))"],
    },
  ],
  [
    'apps/server/src/actors/evergreen/routes.ts',
    {
      reason: 'readResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('posts:read', await readResource(trx, target))"],
    },
  ],
]);

export function readScopesIn(actionsSource: string): ReadonlySet<string> {
  const list = /READ_SCOPES = \[([^\]]*)\]/.exec(actionsSource)?.[1] ?? '';
  return new Set([...list.matchAll(/'([a-z_]+:read)'/g)].map((match) => match[1] ?? ''));
}

type Call = { readonly line: number; readonly text: string };

const LOGICAL: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
]);

function unwrapped(expression: ts.Expression): ts.Expression | undefined {
  return ts.isAwaitExpression(expression) ||
    ts.isVoidExpression(expression) ||
    ts.isParenthesizedExpression(expression) ||
    ts.isNonNullExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isTypeAssertionExpression(expression)
    ? expression.expression
    : undefined;
}

function droppedExpressions(expression: ts.Expression): ts.Expression[] {
  const inner = unwrapped(expression);
  if (inner !== undefined) return droppedExpressions(inner);
  if (ts.isConditionalExpression(expression)) {
    return [
      ...droppedExpressions(expression.whenTrue),
      ...droppedExpressions(expression.whenFalse),
    ];
  }
  if (ts.isBinaryExpression(expression)) {
    const kind = expression.operatorToken.kind;
    if (kind === ts.SyntaxKind.CommaToken) {
      return [...droppedExpressions(expression.left), ...droppedExpressions(expression.right)];
    }
    if (LOGICAL.has(kind)) return droppedExpressions(expression.right);
  }
  return [expression];
}

function readAction(call: ts.CallExpression, scopes: ReadonlySet<string>): boolean {
  const callee = call.expression;
  const action = call.arguments[0];
  return (
    ts.isPropertyAccessExpression(callee) &&
    callee.name.text === 'authorize' &&
    action !== undefined &&
    ts.isStringLiteralLike(action) &&
    scopes.has(action.text)
  );
}

function propertyName(property: ts.ObjectLiteralElementLike): string | undefined {
  const name = property.name;
  return name !== undefined && (ts.isIdentifier(name) || ts.isStringLiteral(name))
    ? name.text
    : undefined;
}

function withoutParentheses(value: ts.Expression): ts.Expression {
  return ts.isParenthesizedExpression(value) ? withoutParentheses(value.expression) : value;
}

function isMissing(value: ts.Expression): boolean {
  const bare = withoutParentheses(value);
  return (
    (ts.isIdentifier(bare) && bare.text === 'undefined') ||
    bare.kind === ts.SyntaxKind.NullKeyword ||
    ts.isVoidExpression(bare)
  );
}

function narrows(property: ts.ObjectLiteralElementLike): boolean {
  const name = propertyName(property);
  if (name === 'postId') {
    return (
      ts.isShorthandPropertyAssignment(property) ||
      (ts.isPropertyAssignment(property) && !isMissing(property.initializer))
    );
  }
  if (name !== 'units' || !ts.isPropertyAssignment(property)) return false;
  const units = property.initializer;
  const first = ts.isArrayLiteralExpression(units) ? units.elements[0] : undefined;
  return first !== undefined && !ts.isSpreadElement(first) && !ts.isOmittedExpression(first);
}

function isNarrowed(resource: ts.Expression | undefined): boolean {
  return (
    resource !== undefined &&
    ts.isObjectLiteralExpression(resource) &&
    resource.properties.some(narrows)
  );
}

function discardedReads(file: string, source: string, scopes: ReadonlySet<string>): Call[] {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const found: Call[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isExpressionStatement(node)) {
      for (const dropped of droppedExpressions(node.expression)) {
        if (!ts.isCallExpression(dropped) || !readAction(dropped, scopes)) continue;
        if (isNarrowed(dropped.arguments[1])) continue;
        const line = tree.getLineAndCharacterOfPosition(dropped.getStart(tree)).line + 1;
        found.push({ line, text: dropped.getText(tree).replace(/\s+/g, ' ') });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

function fileDiscards(
  file: string,
  source: string,
  scopes: ReadonlySet<string>,
  allowed: ScopedReadException | undefined,
) {
  const calls = [...(allowed?.calls ?? [])];
  return discardedReads(file, source, scopes).flatMap((call) => {
    const known = calls.indexOf(call.text);
    if (known === -1) return [`${file}:${call.line}`];
    calls.splice(known, 1);
    return [];
  });
}

export function discardedScopedReads(
  sources: ReadonlyMap<string, string>,
  scopes: ReadonlySet<string>,
  exceptions: ReadonlyMap<string, ScopedReadException> = SCOPED_READ_EXCEPTIONS,
): string[] {
  return [...sources]
    .flatMap(([file, source]) =>
      !SERVER_SOURCE.test(file) || isTesting(file)
        ? []
        : fileDiscards(file, source, scopes, exceptions.get(file)),
    )
    .sort();
}
