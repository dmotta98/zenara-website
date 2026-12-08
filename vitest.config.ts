import { configDefaults, defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    // .claude/** holds agent worktrees (with their own node_modules); never collect them.
    exclude: [...configDefaults.exclude, ".next/**", ".open-next/**", ".claude/**"],
  },
});
