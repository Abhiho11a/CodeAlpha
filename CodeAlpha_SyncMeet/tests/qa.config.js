import { defineConfig } from '@playwright/test'
const run = process.env.QA_RUN || 'current'
if (!/^[a-zA-Z0-9_-]+$/.test(run)) throw Error('Invalid QA run identifier')
export default defineConfig({
  testDir: './qa',
  workers: 1,
  retries: 0,
  timeout: 90000,
  expect: { timeout: 7000 },
  outputDir: '../qa-artifacts/traces/' + run,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../qa-artifacts/reports/' + run, open: 'never' }],
    ['json', { outputFile: '../qa-artifacts/reports/' + run + '.json' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10000,
  },
  projects: [
    {
      name: 'permissions',
      testMatch: /reliability.spec.js/,
      use: {
        browserName: 'chromium',
        channel: process.env.CI ? undefined : 'chrome',
        launchOptions: { args: ['--use-fake-device-for-media-stream'] },
      },
    },
    {
      name: 'load',
      testMatch: /load.spec.js/,
      use: {
        browserName: 'chromium',
        channel: process.env.CI ? undefined : 'chrome',
      },
    },
    {
      name: 'chromium',
      testIgnore: /load.spec.js|reliability.spec.js/,
      use: {
        channel: process.env.CI ? undefined : 'chrome',
        browserName: 'chromium',
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--autoplay-policy=no-user-gesture-required',
          ],
        },
      },
    },
    {
      name: 'firefox',
      testMatch: /compat.spec.js/,
      use: {
        browserName: 'firefox',
        launchOptions: {
          firefoxUserPrefs: {
            'media.navigator.streams.fake': true,
            'media.navigator.permission.disabled': true,
          },
        },
      },
    },
    {
      name: 'webkit',
      testMatch: /compat.spec.js/,
      use: { browserName: 'webkit' },
    },
  ],
})
