import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { execSync } from 'node:child_process'

const git = (args: string) => {
  try {
    return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return ''
  }
}

const appTag = process.env.APP_VERSION || git('describe --tags --exact-match')
const appBranch =
  process.env.APP_BRANCH ||
  process.env.GITHUB_REF_NAME ||
  git('symbolic-ref --short -q HEAD')
const appCommit = (
  process.env.APP_COMMIT ||
  git('rev-parse HEAD') ||
  ''
).slice(0, 7)

const currentDir = dirname(fileURLToPath(import.meta.url))

export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@vueuse/nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,
  css: ['~/assets/css/main.css'],
  fonts: {
    families: [
      {
        name: 'Inter',
        provider: 'google',
        weights: ['400', '500', '600', '700', '800']
      }
    ]
  },
  icon: {
    customCollections: [
      {
        prefix: 'custom',
        dir: './app/assets/icons'
      }
    ]
  },
  runtimeConfig: {
    public: {
      appVersion: appTag || appBranch || 'dev',
      appCommit
    }
  },
  nitro: {
    output: {
      publicDir: resolve(currentDir, '../backend/ui/dist')
    }
  }
})
