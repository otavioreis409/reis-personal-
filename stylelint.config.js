/** @type {import('stylelint').Config} */
module.exports = {
  extends: ['stylelint-config-standard', 'stylelint-config-recess-order'],
  plugins: ['stylelint-scss'],
  rules: {
    'selector-class-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$',
    'custom-property-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
    'color-hex-case': 'lower',
    'color-hex-length': 'short',
    'unit-case': 'lower',
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global', 'local', 'deep'] }],
    'property-no-unknown': [true, { ignoreProperties: ['box-sizing', 'tap-highlight-color', 'font-smoothing', 'scroll-behavior'] }],
    'declaration-block-no-duplicate-properties': true,
    'declaration-block-no-shorthand-property-overrides': true,
    'font-family-no-missing-generic-family-keyword': true,
    'function-url-quotes': 'always',
    'length-zero-no-unit': true,
    'max-empty-lines': 2,
    'no-descending-specificity': true,
    'no-duplicate-selectors': true,
    'selector-max-compound-selectors': 4,
    'selector-max-id': 0,
    'shorthand-property-no-redundant-values': true,
    'value-list-comma-newline-after': 'always-multi-line',
    'scss/at-rule-no-unknown': true,
    'scss/dollar-variable-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
    'scss/percent-placeholder-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
  },
  ignoreFiles: ['node_modules/**', 'dist/**', '*.min.css']
};