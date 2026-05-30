import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { FRAMEWORKS } from '../../src/utils/frameworks'
import { getProjectInfo } from '../../src/utils/get-project-info'

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

afterEach(() => {
  delete globalWithOptionalDeno.Deno
})

describe('get project info', async () => {
  it.each([
    {
      name: 'nuxt',
      type: {
        framework: FRAMEWORKS.nuxt3,
        isSrcDir: false,
        typescript: true,
        tailwindConfigFile: 'tailwind.config.ts',
        tailwindCssFile: 'assets/css/tailwind.css',
        tailwindVersion: 'v4',
        aliasPrefix: '@',
        packageManager: 'pnpm',
      },
    },
    {
      name: 'vite',
      type: {
        framework: FRAMEWORKS.vite,
        isSrcDir: true,
        typescript: true,
        tailwindConfigFile: 'tailwind.config.js',
        tailwindCssFile: 'src/index.css',
        tailwindVersion: 'v4',
        aliasPrefix: null,
        packageManager: 'pnpm',
      },
    },
    {
      name: 'vite-tw3',
      type: {
        framework: FRAMEWORKS.vite,
        isSrcDir: true,
        typescript: true,
        tailwindConfigFile: 'tailwind.config.js',
        tailwindCssFile: 'src/index.css',
        tailwindVersion: 'v3',
        aliasPrefix: null,
        packageManager: 'pnpm',
      },
    },
  ])(`getProjectType($name) -> $type`, async ({ name, type }) => {
    expect(
      await getProjectInfo(
        path.resolve(__dirname, `../fixtures/frameworks/${name}`),
      ),
    ).toStrictEqual(type)
  })

  it('supports deno + vite fixture', async () => {
    globalWithOptionalDeno.Deno = {}

    expect(
      await getProjectInfo(
        path.resolve(__dirname, '../fixtures/frameworks/deno-vite'),
      ),
    ).toStrictEqual({
      framework: FRAMEWORKS.vite,
      isSrcDir: true,
      typescript: false,
      tailwindConfigFile: null,
      tailwindCssFile: 'src/index.css',
      tailwindVersion: 'v4',
      aliasPrefix: '@',
      packageManager: 'deno',
    })
  })
})
