import type { TsConfigResult } from 'get-tsconfig'
import fs from 'fs-extra'
import path from 'pathe'

export interface DenoConfig {
  imports?: Record<string, string>
  compilerOptions?: { paths?: Record<string, string | string[]> }
  workspace?: string[]
  nodeModulesDir?: string
  tasks?: Record<string, string>
}

export function isDenoRuntime(): boolean {
  return 'Deno' in globalThis
}

export function getDenoConfig(cwd: string): DenoConfig | null {
  for (const filename of ['deno.json', 'deno.jsonc']) {
    const filepath = path.join(cwd, filename)
    if (fs.existsSync(filepath)) {
      const content = fs.readFileSync(filepath, 'utf8')
      const cleaned = content
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
      return JSON.parse(cleaned) as DenoConfig
    }
  }

  return null
}

/**
 * Extract npm dependency names and versions from deno.json imports.
 */
export function getDenoImportsAsDependencies(
  denoConfig: DenoConfig,
): Record<string, string> {
  const deps: Record<string, string> = {}

  for (const specifier of Object.values(denoConfig.imports ?? {})) {
    const match = specifier.match(/^npm:((?:@[^/@]+\/)?[^@]+)(?:@(.*))?$/)
    if (match?.[1]) {
      deps[match[1]] = match[2] || '*'
    }
  }

  return deps
}

export function getDenoAliasTsConfig(cwd: string): TsConfigResult | null {
  if (!isDenoRuntime()) {
    return null
  }

  const denoConfig = getDenoConfig(cwd)
  const denoPaths = denoConfig?.compilerOptions?.paths

  if (!denoPaths || !Object.keys(denoPaths).length) {
    return null
  }

  const denoConfigPath = fs.existsSync(path.join(cwd, 'deno.json'))
    ? path.join(cwd, 'deno.json')
    : path.join(cwd, 'deno.jsonc')

  const normalizedPaths = Object.fromEntries(
    Object.entries(denoPaths).map(([alias, mappings]) => [
      alias,
      Array.isArray(mappings) ? mappings : [mappings],
    ]),
  )

  return {
    path: denoConfigPath,
    config: {
      compilerOptions: {
        baseUrl: '.',
        paths: normalizedPaths,
      },
    },
  }
}

export function hasProjectManifest(cwd: string): boolean {
  return (
    fs.existsSync(path.join(cwd, 'package.json'))
    || (
      isDenoRuntime()
      && (
        fs.existsSync(path.join(cwd, 'deno.json'))
        || fs.existsSync(path.join(cwd, 'deno.jsonc'))
      )
    )
  )
}
