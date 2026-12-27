'use strict';

const findExpectCall = require('../util/find-expect-call');

const HINTS = {
  '==': 'to.equal',
  '!=': 'to.not.equal',
  '===': 'to.equal',
  '!==': 'to.not.equal',
  '>': 'to.be.above',
  '>=': 'to.be.at.least',
  '<': 'to.be.below',
  '<=': 'to.be.at.most'
};

module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow comparison operators inside expect()'
    },
    schema: [],
    hasSuggestions: true
  },
  create(context) {
    const source = context.sourceCode ?? context.getSourceCode?.();

    const checkMemberOrCallExpression = (expression) => {
      if (expression.type !== 'MemberExpression' && expression.type !== 'CallExpression')
        return;

      const expect = findExpectCall(expression);
      if (!expect)
        return;

      const args = expect.arguments;
      const [firstArgument] = args;
      if (!firstArgument || firstArgument.type !== 'BinaryExpression')
        return;

      const hint = HINTS[firstArgument.operator];
      if (!hint)
        return;

      const suggest = [];
      if (source) {
        const leftText = source.getText(firstArgument.left);
        const rightText = source.getText(firstArgument.right);
        suggest.push({
          desc: `Replace with expect(${leftText}).${hint}(${rightText})`,
          fix(fixer) {
            return fixer.replaceText(expression, `expect(${leftText}).${hint}(${rightText})`);
          }
        });
      }

      context.report({
        node: firstArgument,
        message: `operator "${firstArgument.operator}" used in expect(), use "${hint}()" instead`,
        suggest
      });
    };
    return {
      ReturnStatement(node) {
        if (
          node.argument && node.argument.type === 'CallExpression' &&
          node.argument.callee
        ) {
          checkMemberOrCallExpression(node.argument);
        } else if (node.argument && node.argument.type === 'MemberExpression') {
          checkMemberOrCallExpression(node.argument);
        }
      },
      ExpressionStatement(node) {
        const {expression} = node;
        checkMemberOrCallExpression(expression);
      }
    };
  }
};
