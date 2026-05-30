import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { detectPackageManager } from 'nypm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getPackageManager,
  getPackageManagerFromUserAgent,
} from '../../../src/utils/updaters/update-dependencies'

vi.mock('nypm', () => ({
  detectPackageManager: vi.fn(),
}))

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

const originalUserAgent = process.env.npm_config_user_agent

describe('get package manager detection matrix', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete globalWithOptionalDeno.Deno
    delete process.env.npm_config_user_agent
    vi.mocked(detectPackageManager).mockResolvedValue(undefined as any)
  })

  afterEach(() => {
    delete globalWithOptionalDeno.Deno
    process.env.npm_config_user_agent = originalUserAgent
  })

  it('prefers nypm detection result over heuristics', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-pm-detected-'))
    await fs.writeJSON(path.join(cwd, 'deno.json'), { imports: {} })
    globalWithOptionalDeno.Deno = {}
    vi.mocked(detectPackageManager).mockResolvedValue({
      name: 'pnpm',
      command: 'pnpm',
    } as any)

    await expect(getPackageManager(cwd, { withFallback: true })).resolves.toBe('pnpm')
  })

  it('returns deno when runtime is deno and deno manifest exists', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-pm-deno-'))
    await fs.writeJSON(path.join(cwd, 'deno.json'), { imports: {} })
    globalWithOptionalDeno.Deno = {}

    await expect(getPackageManager(cwd, { withFallback: false })).resolves.toBe('deno')
  })

  it('does not use deno manifest signal in node runtime', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-pm-node-'))
    await fs.writeJSON(path.join(cwd, 'deno.json'), { imports: {} })

    await expect(getPackageManager(cwd, { withFallback: false })).resolves.toBe('npm')
  })

  it('returns npm when no signals and fallback is disabled', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-pm-npm-'))

    await expect(getPackageManager(cwd, { withFallback: false })).resolves.toBe('npm')
  })

  it('uses user agent fallback when fallback is enabled', async () => {
    const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'shadcn-vue-pm-ua-'))
    process.env.npm_config_user_agent = 'deno/1.46.3'

    await expect(getPackageManager(cwd, { withFallback: true })).resolves.toBe('deno')
  })

  it('detects deno from user agent parser helper', () => {
    expect(getPackageManagerFromUserAgent('deno/1.46.3')).toBe('deno')
  })
})
