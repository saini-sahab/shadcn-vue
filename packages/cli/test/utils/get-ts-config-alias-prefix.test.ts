import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, describe, expect, it } from 'vitest'

import { getTsConfigAliasPrefix } from '../../src/utils/get-project-info'

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

afterEach(() => {
  delete globalWithOptionalDeno.Deno
})

describe('get ts config alias prefix', async () => {
  it.each([
    {
      name: 'nuxt',
      prefix: '@',
    },
    // {
    //   name: 'vite',
    //   prefix: '@',
    // },
    // {
    //   name: 'next-app-custom-alias',
    //   prefix: '@custom-alias',
    // },
  ])(`getTsConfigAliasPrefix($name) -> $prefix`, async ({ name, prefix }) => {
    expect(
      await getTsConfigAliasPrefix(
        path.resolve(__dirname, `../fixtures/frameworks/${name}`),
      ),
    ).toBe(prefix)
  })

  it('prefers tsconfig paths over deno paths when both exist', async () => {
    globalWithOptionalDeno.Deno = {}
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-ts-alias-'))

    await fs.writeJSON(path.join(cwd, 'tsconfig.json'), {
      compilerOptions: {
        paths: {
          '~/*': ['./src/*'],
        },
      },
    })
    await fs.writeJSON(path.join(cwd, 'deno.json'), {
      compilerOptions: {
        paths: {
          '@/*': ['./deno-src/*'],
        },
      },
    })

    expect(await getTsConfigAliasPrefix(cwd)).toBe('~')
  })

  it('falls back to deno paths when tsconfig has no paths', async () => {
    globalWithOptionalDeno.Deno = {}
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-deno-alias-'))

    await fs.writeJSON(path.join(cwd, 'tsconfig.json'), {
      compilerOptions: {},
    })
    await fs.writeJSON(path.join(cwd, 'deno.json'), {
      compilerOptions: {
        paths: {
          '@/*': ['./app/*'],
        },
      },
    })

    expect(await getTsConfigAliasPrefix(cwd)).toBe('@')
  })

  it('normalizes a trailing slash alias prefix', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-alias-slash-'))

    await fs.writeJSON(path.join(cwd, 'tsconfig.json'), {
      compilerOptions: {
        paths: {
          '@/': ['./src/'],
        },
      },
    })

    expect(await getTsConfigAliasPrefix(cwd)).toBe('@')
  })
})
