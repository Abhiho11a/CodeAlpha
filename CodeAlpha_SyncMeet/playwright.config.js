import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testIgnore: '**/qa/**',
  timeout: 90000,
  use: {
    baseURL: 'http://localhost:4180',
    channel: process.env.CI ? undefined : 'chrome',
    permissions: ['camera', 'microphone'],
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
      ],
    },
  },
  webServer: {
    command: 'node tests/serve.js',
    url: 'http://localhost:4180/api/v1/health',
    timeout: 120000,
    env: {
      ORIGIN: 'http://localhost:4180',
      PORT: '4180',
      STUN_URLS: '',
      TURN_URLS: '',
      STORAGE_DIR: '.private/e2e',
    },
  },
})
