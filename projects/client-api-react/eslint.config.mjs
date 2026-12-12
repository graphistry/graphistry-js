import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';

export default [
  js.configs.recommended,
  {
    ...react.configs.flat.recommended,
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: 'detect' },
    },
  },
  {
    // Keep the tooling upgrade from changing runtime metadata or warning behavior.
    files: ['src/index.js'],
    rules: {
      'react/display-name': 'off',
      'react/prop-types': 'off',
    },
  },
];
