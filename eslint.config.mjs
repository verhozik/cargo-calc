import js from '@eslint/js';
export default [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    ignores: ['node_modules/**'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'Literal[value=/^https:\\/\\/d5dp37nfqlccbp2nljhr/]',
        message: 'Хардкод адреса API запрещён: используйте window.CC_API (config.js).'
      }],
      'no-unused-vars': 'warn',
      'no-undef': 'off'
    }
  },
  { files: ['config.js'], rules: { 'no-restricted-syntax': 'off' } },
  { files: ['sw.js'], rules: { 'no-restricted-syntax': 'off' } },
  { files: ['scripts/**'], rules: { 'no-restricted-syntax': 'off' } }
];
