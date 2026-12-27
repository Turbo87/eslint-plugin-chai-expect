'use strict';

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow expect(...) calls without an assertion'
    },
    schema: []
  },
  create(context) {
    function checkCallee(callee, node) {
      if (callee.type === 'Identifier' && callee.name === 'expect') {
        context.report({
          node,
          message: 'expect(...) used without assertion'
        });
      }
    }

    return {
      ReturnStatement(node) {
        if (node.argument?.type === 'CallExpression' && node.argument.callee) {
          checkCallee(node.argument.callee, node.argument);
        }
      },
      ExpressionStatement(node) {
        const {expression} = node;
        if (expression?.type !== 'CallExpression') {
          return;
        }

        checkCallee(expression.callee, node);
      },
      ArrowFunctionExpression(node) {
        if (node.body?.type === 'CallExpression' && node.body.callee) {
          checkCallee(node.body.callee, node.body);
        }
      }
    };
  }
};
