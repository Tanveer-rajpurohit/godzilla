import { defineConfig, devices } from "@playwright/test";

// Uses the Edge already on the PC, so no browser download is needed.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: "http://localhost:5173", channel: "msedge" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel: "msedge" } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: "pnpm dev", url: "http://localhost:5173", reuseExistingServer: true },
});
