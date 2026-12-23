import tseslint from 'typescript-eslint';

const noMathRandom = {
  object: 'Math',
  property: 'random',
  message: 'Use src/sim/rng.ts so results can be repeated.',
};

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  tseslint.configs.recommended,
  { rules: { eqeqeq: 'error' } },
  {
    // The rules in CLAUDE.md: no graphics, no page, no real clock, no unseeded randomness.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'three', message: 'src/sim must not use Three.js.' }],
          patterns: [
            {
              group: ['three/*', '**/render/**', '**/ui/**', '**/audio/**', '**/input/**', '**/save/**'],
              message: 'src/sim may only import from src/sim and src/data.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window', 'document', 'navigator', 'localStorage', 'performance', 'Date',
        'setTimeout', 'setInterval', 'requestAnimationFrame', 'globalThis', 'crypto',
      ],
      'no-restricted-properties': ['error', noMathRandom],
    },
  },
);
