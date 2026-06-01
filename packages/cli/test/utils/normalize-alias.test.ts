import { describe, expect, it } from 'vitest'

import { normalizeAliasPrefix } from '../../src/utils/normalize-alias'

describe('normalizeAliasPrefix', () => {
  it.each([
    { input: '@/*', expected: '@' }, // Vite / Vue standard.
    { input: '~/*', expected: '~' }, // Nuxt root alias.
    { input: '#build/*', expected: '#build' }, // Nuxt generated build alias.
    { input: '#imports', expected: '#imports' }, // Nuxt auto-import alias.
    { input: '@components/*', expected: '@components' }, // Custom component alias.
    { input: '@acme/ui/*', expected: '@acme/ui' }, // Monorepo package-style alias.
    { input: '$lib/*', expected: '$lib' }, // SvelteKit-style alias key.
    { input: '@/', expected: '@' }, // Common trailing-slash variant.
    { input: '', expected: null }, // Invalid/empty alias key.
  ])('normalizes "$input" to "$expected"', ({ input, expected }) => {
    expect(normalizeAliasPrefix(input)).toBe(expected)
  })
})
