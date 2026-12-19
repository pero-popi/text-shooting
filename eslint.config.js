import neostandard from 'neostandard'
import globals from 'globals'

export default [
  {
    // Built and generated files
    ignores: ['.output/**', '.wxt/**']
  },
  ...neostandard({
    ts: true,
    ignores: ['.output/**', '.wxt/**']
  }),
  {
    files: ['src/**/*.{js,ts}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        // Auto-imported by WXT
        defineContentScript: 'readonly',
        defineUnlistedScript: 'readonly',
        injectScript: 'readonly'
      }
    }
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts'],
    languageOptions: {
      globals: globals.node
    }
  },
  {
    files: ['bench/**/*.mjs'],
    languageOptions: {
      globals: globals.node
    }
  },
  {
    // Named exports only (see CLAUDE.md)
    files: ['**/*.{js,mjs,ts}'],
    rules: {
      'no-restricted-exports': ['error', {
        restrictDefaultExports: { direct: true, named: true, defaultFrom: true, namedFrom: true, namespaceFrom: true }
      }]
    }
  },
  {
    // WXT's entry points and the tools' config files must export default
    files: ['src/entrypoints/**', '*.config.{js,mjs,ts}'],
    rules: {
      'no-restricted-exports': 'off'
    }
  }
]
