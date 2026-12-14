import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.int.test.ts'],
    exclude: configDefaults.exclude,
    fileParallelism: false,
  },
});
