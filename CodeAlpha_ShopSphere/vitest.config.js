export default {
  esbuild: { jsx: "automatic" },
  test: {
    include: ["server/tests/**/*.test.js", "client/src/**/*.test.jsx"],
    testTimeout: 30000,
    hookTimeout: 240000,
  },
};
