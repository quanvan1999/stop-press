import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:5201/',
    viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'vi-VN',
    launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] },
    permissions: ['microphone'], screenshot: 'only-on-failure',
  },
  webServer: { command: 'pnpm vite build && pnpm vite preview --port 5201 --strictPort', url: 'http://localhost:5201/', reuseExistingServer: false },
})
