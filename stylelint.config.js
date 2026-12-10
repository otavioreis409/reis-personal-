/** @type {import('stylelint').Config} */
const config = {
  // No extends - stylelint-config-standard has rules incompatible with stylelint 16
  plugins: ['stylelint-scss', 'stylelint-order'],
  rules: {
    // Core rules that work in stylelint 16
    'declaration-block-no-duplicate-properties': true,
    'declaration-block-no-shorthand-property-overrides': true,
    'font-family-no-missing-generic-family-keyword': true,
    'function-url-quotes': 'always',
    'no-duplicate-selectors': null,
    'shorthand-property-no-redundant-values': null,
    'length-zero-no-unit': null,
    'keyframes-name-pattern': null,
    
    // SCSS rules
    'scss/at-rule-no-unknown': true,
    'scss/dollar-variable-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
    'scss/percent-placeholder-pattern': '^[a-z][a-z0-9]*(-[a-z0-9]+)*$',
    
    // Order rules (from stylelint-config-recess-order)
    'order/properties-order': null,  // Disable for legacy codebase
  },
  ignoreFiles: ['node_modules/**', 'dist/**', '*.min.css', 'spell-ui.css', 'assets/fonts/fonts.css', 'layout-v2.css']
};

export default config;