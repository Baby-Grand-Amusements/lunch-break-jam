import { defineConfig } from 'vite'
// Always use the engine's release build. The debug build takes over Escape and the number keys.
export default defineConfig({
  base: './', server: { port: 5223, strictPort: true },
  resolve: { alias: { littlejsengine: 'littlejsengine/dist/littlejs.esm.min.js' } },
})
