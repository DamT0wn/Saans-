import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["evals/plan.live.ts"], maxWorkers: 1 } });
