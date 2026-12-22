// esbuild 插件：把宿主 primitives 解析到本地测试桩，避免单元测试依赖宿主运行时。
import { fileURLToPath } from 'node:url'

const stubPath = fileURLToPath(new URL('./dsh-primitives-stub.js', import.meta.url))

export const primitivesStubPlugin = {
  name: 'dsh-primitives-stub',
  setup(build) {
    build.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives(\/client)?$/ }, () => ({ path: stubPath }))
  },
}
