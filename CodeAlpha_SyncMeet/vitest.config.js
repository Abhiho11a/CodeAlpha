import react from '@vitejs/plugin-react'
export default {
  plugins: [react()],
  test: {
    setupFiles: ['server/tests/env.js'],
    include: ['**/*.test.{js,jsx}'],
    hookTimeout: 120000,
    testTimeout: 30000,
  },
}
