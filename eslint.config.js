// ESLint settings. "npm run lint" checks for mistakes; "npm run format" fixes the code style.
// We use ESLint's own style rules as the formatter instead of Prettier on purpose: Prettier would rewrap
// almost every line of the existing code (and break the tests that read the source text), while these rules
// only fix what is really inconsistent (quotes, semicolons, spacing) and leave the layout as it is.
const globals = require('globals');
const stylistic = require('@stylistic/eslint-plugin');
const tseslint = require('typescript-eslint');

// The app's files talk to each other through names on window (each file sets one, like SMRemind or GM).
const APP_GLOBALS = [
  'SM', 'SMAI', 'SMAsk', 'SMAssist', 'SMTalk', 'SMSignOut', 'SMGuard', 'SMSearch', 'SMRemind', 'SMSignout', 'SMDrafts', 'SMPoll', 'SMLook', 'SMWrite', 'SMText',
  'SMYear', 'SMDevice', 'SMGuide', 'SMMime', 'SMRules', 'SMDeadlines', 'SMIcs', 'SMDigest', 'SMPdf', 'SMTester', 'SMTheme',
  'SMSpace', 'SMReport', 'SMFormat', 'SMStats', 'SMGcal', 'SMSurvey', 'SMApp', 'GM', 'DOMPurify', 'THREE', 'SAMPLE_MAIL', 'pdfjsLib', 'Rules'
].reduce((o, k) => { o[k] = 'writable'; return o; }, {});

const style = {
  '@stylistic/semi': ['error', 'always'],
  '@stylistic/quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: 'always' }],
  '@stylistic/no-trailing-spaces': 'error',
  '@stylistic/eol-last': 'error',
  '@stylistic/comma-spacing': 'error',
  '@stylistic/keyword-spacing': 'error',
  '@stylistic/space-before-blocks': 'error',
  '@stylistic/no-mixed-spaces-and-tabs': 'error'
};
const mistakes = {
  'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }],
  'no-undef': 'error',
  'no-redeclare': 'error',
  'no-dupe-keys': 'error',
  'no-unreachable': 'error',
  'no-constant-condition': ['error', { checkLoops: false }],
  'no-empty': ['error', { allowEmptyCatch: true }],
  eqeqeq: ['error', 'smart']
};

module.exports = [
  { ignores: ['src/app/**', 'node_modules/**', 'app/vendor/**', 'eval/raw/**', 'eval/.models/**', 'app/data/**', 'test-results/**', 'playwright-report/**', 'worker/.wrangler/**'] },
  {
    files: ['app/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, ...globals.serviceworker, ...APP_GLOBALS, module: 'readonly', require: 'readonly' } },
    plugins: { '@stylistic': stylistic },
    rules: { ...mistakes, ...style }
  },
  {
    // Apps Script: every file shares one global scope, and top-level functions are called by name by Google.
    files: ['backend/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.node } },
    plugins: { '@stylistic': stylistic },
    rules: { ...mistakes, ...style, 'no-undef': 'off', 'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }] }
  },
  {
    files: ['tests/**/*.js', 'tools/**/*.js', 'eval/**/*.js', '*.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser } },
    plugins: { '@stylistic': stylistic },
    rules: { ...mistakes, ...style }
  },
  // The server (Cloudflare Worker), in TypeScript: the recommended TypeScript checks plus the same style.
  ...tseslint.configs.recommended.map((c) => Object.assign({}, c, { files: ['worker/**/*.ts'] })),
  {
    files: ['worker/**/*.ts'],
    plugins: { '@stylistic': stylistic },
    rules: { ...style, '@typescript-eslint/no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] }
  },
  { files: ['app/space.js', 'app/sky.js'], languageOptions: { sourceType: 'module' } },
  { files: ['app/mime.js'], languageOptions: { globals: { Buffer: 'readonly', Utilities: 'readonly' } } }
];
