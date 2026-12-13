import { defineConfig } from "vitest/config";
export default defineConfig({ test: { environment: "node", include: [".agents/skills/omni-standard/assets/*.test.ts"], maxWorkers: 2 } });
