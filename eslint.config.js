import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '.workbench/**',
      'apps/**',
      '.forge-workbench/**',
      '.agents/**',
      '.openclaude/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // These scripts evaluate snippets inside the WebView via driver.execute(),
    // so browser globals are legitimate here even though the file is Node.
    files: ['cases/03-hortifruti-mobile/appium/**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        window: 'readonly',
        document: 'readonly',
        getComputedStyle: 'readonly',
        Event: 'readonly',
        HTMLInputElement: 'readonly',
      },
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
      },
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      'no-undef': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message:
            'waitForTimeout is forbidden. Use web-first assertions or expect.poll to wait for a real condition.',
        },
      ],
    },
  },
);
