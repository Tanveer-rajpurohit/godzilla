import { defineConfig } from "@playwright/test";
import type { Size } from "./e2e/app";

// These tests open the real Windows app. Build it first: pnpm tauri build --debug --no-bundle
export default defineConfig<Size>({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  projects: [
    { name: "phone", use: { size: { width: 390, height: 844 } } },
    { name: "desktop", use: { size: { width: 1280, height: 800 } } },
  ],
});
