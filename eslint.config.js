import tseslint from 'typescript-eslint';

// The house limits (clean-code): small functions, few parameters, shallow nesting.
const SIZE_LIMITS = {
  'max-lines-per-function': ['error', { max: 20, skipBlankLines: true, skipComments: true }],
  'max-params': ['error', 3],
  'max-depth': ['error', 3],
  complexity: ['error', 10],
  'max-lines': ['error', 300],
};

export default tseslint.config(...tseslint.configs.recommended, {
  rules: SIZE_LIMITS,
}, {
  // A test's describe block holds many small tests; the limit applies to each test's body.
  files: ['**/*.test.ts'],
  rules: { 'max-lines-per-function': 'off' },
});
