import { afterEach, describe, expect, it } from 'vitest'
import { transformSFC } from '../../src/utils/transformers/transform-sfc'

const globalWithOptionalDeno = globalThis as typeof globalThis & {
  Deno?: Record<string, unknown>
}

afterEach(() => {
  delete globalWithOptionalDeno.Deno
})

describe('transformSFC in deno runtime', () => {
  it('skips detype transform and returns raw SFC content', async () => {
    globalWithOptionalDeno.Deno = {}

    const raw = `<script setup lang="ts">
interface Props extends BaseProps {
  foo?: string
}
const props = defineProps<Props>()
</script>
`

    const result = await transformSFC({
      filename: 'Component.vue',
      raw,
      config: { typescript: false } as any,
    })

    expect(result).toBe(raw)
  })
})
