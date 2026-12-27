'use strict';

const findExpectCall = require('../util/find-expect-call');

const PROPERTY_TERMINATORS = [
  'ok',
  'true',
  'false',
  'null',
  'undefined',
  'exist',
  'empty',
  'arguments'
];

const ruleSchema = [
  {
    type: 'object',
    properties: {
      properties: {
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
      description: 'Disallow calling terminating assertion properties as functions',
      // ESLint 2 ignores fixes if docs exists without this
      fixable: 'code'
    },
    schema: ruleSchema,
    fixable: 'code'
  },
  create(context) {
    const options = context.options[0] || {};
    const additionalTerminators = options.properties || [];
    const validTerminators = [...PROPERTY_TERMINATORS, ...additionalTerminators];

    function checkUseAsFunction(expression) {
      if (expression.type !== 'CallExpression')
        return;

      const {callee} = expression;
      if (callee.type !== 'MemberExpression')
        return;

      const {property} = callee;
      if (property.type !== 'Identifier' || !validTerminators.includes(property.name))
        return;

      const expectCall = findExpectCall(callee.object);
      if (!expectCall)
        return;

      const source = context.sourceCode ?? context.getSourceCode();

      const calleeText = source.getText(callee);
      const expectText = source.getText(expectCall);
      const assertionText = calleeText.slice(expectText.length + 1);

      context.report({
        node: property,
        message: `"${assertionText}" used as function`,
        fix(fixer) {
          return fixer.replaceText(expression, source.getText(callee));
        }
      });
    }

    return {
      ReturnStatement(node) {
        const {argument} = node;
        if (argument) {
          checkUseAsFunction(argument);
        }
      },
      ExpressionStatement(node) {
        const {expression} = node;
        checkUseAsFunction(expression);
      }
    };
  }
};
