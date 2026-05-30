import type { PackageJson } from 'type-fest'
import fs from 'fs-extra'
import path from 'pathe'
import {
  getDenoConfig,
  getDenoImportsAsDependencies,
  isDenoRuntime,
} from '@/src/utils/get-deno-config'

export function getPackageInfo(
  cwd: string = '',
  shouldThrow: boolean = true,
): PackageJson | null {
  const packageJsonPath = path.join(cwd, 'package.json')
  const packageJsonExists = fs.existsSync(packageJsonPath)

  if (!packageJsonExists && isDenoRuntime()) {
    const denoConfig = getDenoConfig(cwd)
    if (denoConfig) {
      return {
        dependencies: getDenoImportsAsDependencies(denoConfig),
        devDependencies: {},
      } as PackageJson
    }

    if (shouldThrow) {
      throw new Error(`No package.json or deno.json found in ${cwd}`)
    }

    return null
  }

  return fs.readJSONSync(packageJsonPath, {
    throws: shouldThrow,
  }) as PackageJson
}
