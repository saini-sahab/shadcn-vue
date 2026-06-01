/**
 * Strip the wildcard (`/*`) and trailing-slash (`/`) decorators that appear
 * in tsconfig / deno `compilerOptions.paths` keys and mapping values so they
 * can be used as plain prefix strings.
 *
 * Examples: `@/*` → `@`, `@/` → `@`, `./src/` → `./src`
 *
 * Pass `preserveRoot: true` when a bare `/` should be kept as-is (used
 * internally during path resolution where `/` is a meaningful value).
 */
export function stripAliasDecorators(
  value: string,
  options: { preserveRoot?: boolean } = {},
): string {
  if (options.preserveRoot && value === '/') {
    return '/'
  }

  return value.replace(/\/\*$/, '').replace(/\/+$/, '')
}

/**
 * Normalizes an alias key from `compilerOptions.paths` into a plain prefix
 * string suitable for use in `components.json`, returning `null` when the
 * result would be empty.
 *
 * This is the public entry-point used by `get-project-info` and its tests.
 */
export function normalizeAliasPrefix(alias: string): string | null {
  return stripAliasDecorators(alias) || null
}
