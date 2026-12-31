/** S-821: every place in Gas's own code that makes an error, and what of its message is not written in the code itself. */
import ts from "typescript";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

export type Site = { file: string; line: number; of: string };

const fixed = (x: ts.Expression): boolean =>
  ts.isStringLiteral(x) ||
  ts.isNoSubstitutionTemplateLiteral(x) ||
  (ts.isParenthesizedExpression(x) && fixed(x.expression)) ||
  (ts.isConditionalExpression(x) && fixed(x.whenTrue) && fixed(x.whenFalse)) ||
  (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.PlusToken && fixed(x.left) && fixed(x.right));

/** The parts of a message that are worked out when it is thrown. */
const parts = (x: ts.Expression): ts.Expression[] => {
  if (fixed(x)) return [];
  if (ts.isParenthesizedExpression(x)) return parts(x.expression);
  if (ts.isTemplateExpression(x)) return x.templateSpans.flatMap((s) => parts(s.expression));
  if (ts.isConditionalExpression(x)) return [...parts(x.whenTrue), ...parts(x.whenFalse)];
  if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.PlusToken) return [...parts(x.left), ...parts(x.right)];
  return [x];
};

/** An error caught here and thrown on: its words were read where it was made. */
const caught = (x: ts.Identifier) => {
  for (let up: ts.Node = x; up; up = up.parent)
    if (ts.isCatchClause(up) && up.variableDeclaration?.name.getText() === x.text) return true;
  return false;
};

export function throwSites(file: string, text: string): { all: number; open: Site[] } {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const open: Site[] = [];
  let all = 0;
  const add = (x: ts.Expression) =>
    parts(x).forEach((p) => open.push({ file, line: source.getLineAndCharacterOfPosition(p.getStart()).line + 1, of: p.getText().replace(/\s+/g, " ") }));
  const makes = (x: ts.Node): x is ts.NewExpression | ts.CallExpression =>
    (ts.isNewExpression(x) || ts.isCallExpression(x)) && /^(?:\w+\.)*(?:[A-Z]\w*)?(?:Error|Exception)$/.test(x.expression.getText());
  const visit = (x: ts.Node) => {
    if (makes(x)) {
      all++;
      (x.arguments ?? []).forEach(add);
    } else if (ts.isThrowStatement(x) && !makes(x.expression)) {
      all++;
      if (!(ts.isIdentifier(x.expression) && caught(x.expression))) add(x.expression);
    } else if (ts.isCallExpression(x) && /^(?:Promise\.)?reject$/.test(x.expression.getText())) {
      all++;
      x.arguments.filter((a) => !makes(a)).forEach(add);
    }
    ts.forEachChild(x, visit);
  };
  visit(source);
  return { all, open };
}
