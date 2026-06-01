import type { TsConfigResult } from 'get-tsconfig'
import { createPathsMatcher } from 'get-tsconfig'
import path from 'pathe'
import { stripAliasDecorators } from '@/src/utils/normalize-alias'

export function resolveImport(importPath: string, config: TsConfigResult) {
  // Prefer explicit compilerOptions.paths handling first. This avoids
  // get-tsconfig edge cases for prefix-style aliases like "@/": "./src/".
  const pathMappedResult = resolveFromPathsConfig(importPath, config)
  if (pathMappedResult) {
    return pathMappedResult
  }

  // Keep matcher as a fallback for any remaining patterns.
  const matcher = createPathsMatcher(config)
  if (matcher === null) {
    return
  }
  const paths = matcher(importPath)
  if (paths[0]) {
    return paths[0]
  }

  return undefined
}

function resolveFromPathsConfig(
  importPath: string,
  config: TsConfigResult,
) {
  const tsconfigPaths = config.config.compilerOptions?.paths ?? {}
  const baseUrl = config.config.compilerOptions?.baseUrl ?? '.'
  const configDir = path.dirname(config.path)
  const resolvedBaseUrl = path.resolve(configDir, baseUrl)

  // Match more specific aliases first (e.g. "@/components/*" before "@/*").
  const sortedEntries = Object.entries(tsconfigPaths).sort(
    (a, b) => normalizeAliasToken(b[0]).length - normalizeAliasToken(a[0]).length,
  )

  for (const [pattern, mappings] of sortedEntries) {
    const mappingArray = Array.isArray(mappings) ? mappings : [mappings]
    const firstMapping = mappingArray[0]
    if (!firstMapping) {
      continue
    }

    const importSuffix = getImportSuffix(importPath, pattern)
    if (importSuffix === null) {
      continue
    }

    // Resolve using the first mapping, mirroring TS/get-tsconfig behavior.
    const target = applySuffixToMapping(
      String(firstMapping),
      importSuffix,
      pattern,
    )
    return path.resolve(resolvedBaseUrl, target)
  }

  return undefined
}

function normalizeAliasToken(value: string) {
  return stripAliasDecorators(value, { preserveRoot: true })
}

function getImportSuffix(importPath: string, pattern: string) {
  const normalizedPattern = normalizeAliasToken(pattern)
  // Support both wildcard aliases ("@/*") and prefix aliases ("@/").
  const supportsNestedPaths = pattern.includes('*') || pattern.endsWith('/')

  if (importPath === normalizedPattern) {
    return ''
  }

  if (supportsNestedPaths && importPath.startsWith(`${normalizedPattern}/`)) {
    return importPath.slice(normalizedPattern.length + 1)
  }

  // Keep compatibility with existing behavior where a non-wildcard alias key
  // can still resolve nested imports (e.g. "lib" -> "lib/utils").
  if (pattern.includes('*') === false && importPath.startsWith(`${normalizedPattern}/`)) {
    return importPath.slice(normalizedPattern.length + 1)
  }

  return null
}

function applySuffixToMapping(
  mapping: string,
  suffix: string,
  pattern: string,
) {
  const normalizedPattern = normalizeAliasToken(pattern)
  const normalizedMapping = normalizeAliasToken(mapping)

  const isSelfReferentialMapping
    = normalizedMapping === normalizedPattern
      || normalizedMapping.startsWith(`${normalizedPattern}/`)

  let rewrittenMapping = mapping
  if (isSelfReferentialMapping) {
    // Avoid creating a literal "@" folder for mappings like "@/*" -> "@/*"
    // or "@/*" -> "@/src/*". We strip the alias token before resolving.
    const withoutAliasPrefix = normalizedMapping
      .slice(normalizedPattern.length)
      .replace(/^\/+/, '')
    rewrittenMapping = withoutAliasPrefix || '.'
  }

  if (rewrittenMapping.includes('*')) {
    return rewrittenMapping.replace(/\*/g, suffix)
  }

  if (!suffix) {
    return rewrittenMapping
  }

  return path.posix.join(rewrittenMapping, suffix)
}
