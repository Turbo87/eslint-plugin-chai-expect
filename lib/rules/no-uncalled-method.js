'use strict';

const findExpectCall = require('../util/find-expect-call');

const METHOD_PROPERTIES = [
  'throw',
  'throws',
  'Throw'
];

const ruleSchema = [
  {
    type: 'object',
    properties: {
      methods: {
        type: 'array',
          items: {
            type: 'string'
          }
        },
    },
    additionalProperties: false,
  },
];

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require throw assertions to be called as methods',
      // ESLint 2 ignores fixes if docs exists without this
      fixable: 'code'
    },
    schema: ruleSchema,
    fixable: 'code'
  },
  create(context) {
    const options = context.options[0] || {};
    const additionalMethods = options.methods || [];
    const validMethods = [...METHOD_PROPERTIES, ...additionalMethods];

    function checkUseAsProperty(expression) {
      if (expression.type !== 'MemberExpression')
        return;

      const {property} = expression;
      if (property.type !== 'Identifier' || !validMethods.includes(property.name))
        return;

      const expectCall = findExpectCall(expression.object);
      if (!expectCall)
        return;

      const source = context.sourceCode ?? context.getSourceCode();

      const expectText = source.getText(expectCall);
      const expressionText = source.getText(expression);
      const assertionText = expressionText.slice(expectText.length + 1);

      context.report({
        node: property,
        message: `"${assertionText}" used as property instead of method call`,
        fix(fixer) {
          return fixer.replaceText(expression, expressionText + '()');
        }
      });
    }

    return {
      ReturnStatement(node) {
        const {argument} = node;
        if (argument) {
          checkUseAsProperty(argument);
        }
      },
      ExpressionStatement(node) {
        const {expression} = node;
        checkUseAsProperty(expression);
      }
    };
  }
};
