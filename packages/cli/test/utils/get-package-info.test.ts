import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, describe, expect, it } from 'vitest'
import { hasProjectManifest } from '../../src/utils/get-deno-config'
import { getPackageInfo } from '../../src/utils/get-package-info'

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

afterEach(() => {
  delete globalWithOptionalDeno.Deno
})

describe('get package info runtime gating', () => {
  it('does not treat deno.json as project manifest in node runtime', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-node-runtime-'))
    await fs.writeJSON(path.join(cwd, 'deno.json'), {
      imports: {
        tailwindcss: 'npm:tailwindcss@^4.1.0',
      },
    })

    expect(hasProjectManifest(cwd)).toBe(false)
    expect(getPackageInfo(cwd, false)).toBeNull()
  })

  it('still reads package.json in deno runtime', async () => {
    globalWithOptionalDeno.Deno = {}

    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-deno-runtime-'))
    const packageJson = {
      name: 'deno-runtime-package-json',
      version: '1.0.0',
      dependencies: {
        vue: '^3.5.0',
      },
    }
    await fs.writeJSON(path.join(cwd, 'package.json'), packageJson)

    expect(hasProjectManifest(cwd)).toBe(true)
    expect(getPackageInfo(cwd, true)).toEqual(packageJson)
  })
})
