const js = require('@eslint/js');
const globals = require('globals');

/**
 * 扁平 ESLint 配置（v2 monorepo）。
 * 旧客户端 apps/client-legacy 已冻结，不纳入 lint；重点检查 V2 与共享包。
 */
module.exports = [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      'test-results/**',
      'playwright-report/**',
      'apps/client-legacy/**',
      'apps/client/public/**',
      'tests/*.js',
      'tests/*.cjs',
      'tests/reports/**',
      'tests/screenshots/**',
      '.tmp/**',
      '2026-11-01/**',
      '**/*.min.js',
    ],
  },
  js.configs.recommended,
  {
    files: [
      'apps/client/src/**/*.js',
      'apps/client/vite.config.js',
      'apps/server/src/**/*.js',
      'packages/shared/src/**/*.js',
    ],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-empty': 'off',
      'no-constant-condition': 'warn',
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules: { 'no-unused-vars': 'warn' },
  },
  {
    files: ['tests/e2e/**/*.js', 'tests/e2e/**/*.cjs', 'tests/e2e-legacy/**/*.js', 'playwright*.js', 'server.js', 'scripts/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'commonjs',
      globals: { ...globals.node, ...globals.browser },
    },
    rules: { 'no-unused-vars': 'warn', 'no-empty': 'off' },
  },
];
