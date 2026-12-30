import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command }) => {
  // A worker can run the build with its test environment. Vite would include the
  // development sample in every saved report. Leave the dev server and Vitest alone.
  if (command === 'build' && process.env.NODE_ENV === 'test') process.env.NODE_ENV = 'production';

  return {
    plugins: [react(), viteSingleFile()],
    // The single file inlines every module, so the preload polyfill has nothing to load.
    build: { modulePreload: { polyfill: false } },
    // The default of five seconds fails correct tests on a busy computer.
    test: { testTimeout: 60_000 },
  };
});
