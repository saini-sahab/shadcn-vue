import type { TransformOpts } from '.'
import { transform } from '@unovue/detypes'
import { isDenoRuntime } from '@/src/utils/get-deno-config'

export async function transformSFC(opts: TransformOpts) {
  // Deno runtime should keep SFC content as-is. Running detypes can invoke
  // compiler-sfc paths that fail on unresolved base type extends.
  if (opts.config?.typescript || isDenoRuntime())
    return opts.raw

  return await transformByDetype(opts.raw, opts.filename).then(res => res as string)
}

export async function transformByDetype(content: string, filename: string) {
  return await transform(content, filename, {
    removeTsComments: true,
    prettierOptions: {
      proseWrap: 'never',
    },
  })
}
