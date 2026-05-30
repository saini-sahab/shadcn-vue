import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, describe, expect, it } from 'vitest'
import {
  getDenoConfig,
  getDenoImportsAsDependencies,
  hasProjectManifest,
} from '../../src/utils/get-deno-config'

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

afterEach(() => {
  delete globalWithOptionalDeno.Deno
})

describe('get deno config', () => {
  it('parses deno.jsonc with comments', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-deno-jsonc-'))
    const denoConfigPath = path.join(cwd, 'deno.jsonc')
    await fs.writeFile(
      denoConfigPath,
      `{
  // top-level comment
  "imports": {
    "tailwindcss": "npm:tailwindcss@^4.1.0" /* inline comment */
  }
}`,
      'utf8',
    )

    expect(getDenoConfig(cwd)).toEqual({
      imports: {
        tailwindcss: 'npm:tailwindcss@^4.1.0',
      },
    })
  })

  it('extracts npm dependencies from imports', () => {
    const deps = getDenoImportsAsDependencies({
      imports: {
        tailwindcss: 'npm:tailwindcss@^4.1.0',
        vue: 'npm:@vue/runtime-dom@^3.5.0',
        local: './local.ts',
      },
    })

    expect(deps).toEqual({
      'tailwindcss': '^4.1.0',
      '@vue/runtime-dom': '^3.5.0',
    })
  })

  it('handles npm import parsing edge cases', () => {
    const deps = getDenoImportsAsDependencies({
      imports: {
        noVersion: 'npm:tailwindcss',
        scopedNoVersion: 'npm:@unovue/icons',
        scopedWithVersion: 'npm:@scope/pkg@~2.0.0',
        prerelease: 'npm:react@19.0.0-rc.1',
        malformed: 'npm:',
        nonNpm: 'jsr:@std/path',
      },
    })

    expect(deps).toEqual({
      'tailwindcss': '*',
      '@unovue/icons': '*',
      '@scope/pkg': '~2.0.0',
      'react': '19.0.0-rc.1',
    })
  })

  it('only treats deno.json as a manifest in deno runtime', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-deno-manifest-'))
    await fs.writeJSON(path.join(cwd, 'deno.json'), {
      imports: {},
    })

    expect(hasProjectManifest(cwd)).toBe(false)

    globalWithOptionalDeno.Deno = {}
    expect(hasProjectManifest(cwd)).toBe(true)
  })
})
