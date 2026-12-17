import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
export default [
  {
    ...js.configs.recommended,
    plugins: { react },
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    files: ['**/*.{js,jsx}'],
    rules: {
      ...js.configs.recommended.rules,
      'react/jsx-uses-vars': 'error',
      'react/jsx-no-undef': 'error',
    },
  },
]
