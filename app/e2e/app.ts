import { type Browser, chromium, expect, type Page, test as base } from "@playwright/test";
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

const EXE = process.env.GODZILLA_EXE ?? path.resolve("../target/debug/godzilla.exe");
/** A Monday, so the plan is always the same. */
export const MONDAY = "2026-12-21T09:00:00";

export interface Size {
  size: { width: number; height: number };
}

export class App {
  page!: Page;
  errors: string[] = [];
  /** What GitHub says is the newest version. */
  latest = "v0.0.1";
  private process?: ChildProcess;
  private browser?: Browser;

  constructor(
    readonly dir: string,
    private size: Size["size"],
  ) {}

  /** Opens the app with its own data folder, never the user's. */
  async open({ args = [], date = MONDAY }: { args?: string[]; date?: string | null } = {}) {
    const port = await freePort();
    this.process = spawn(EXE, args, {
      stdio: "ignore",
      env: {
        ...process.env,
        GODZILLA_DATA_DIR: this.dir,
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --autoplay-policy=no-user-gesture-required`,
      },
    });
    await expect(async () => {
      this.browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 2000 });
      const page = this.browser.contexts()[0]?.pages()[0];
      expect(page?.url()).toContain("tauri.localhost");
      this.page = page!;
    }).toPass({ timeout: 25_000 });
    this.page.on("console", (m) => m.type() === "error" && !/youtube|api\.github/.test(m.location().url) && this.errors.push(m.text()));
    this.page.on("pageerror", (e) => this.errors.push(e.message));
    await this.page.setViewportSize(this.size);
    await this.page.route("https://api.github.com/**", (route) => route.fulfill({ json: { tag_name: this.latest } }));
    if (date) await this.page.clock.install({ time: new Date(date) });
    await this.page.reload();
    await expect(this.page.getByRole("navigation")).toBeVisible();
    return this.page;
  }

  async close() {
    await this.browser?.close().catch(() => {});
    if (this.process?.exitCode === null) {
      const gone = new Promise((done) => this.process!.once("exit", done));
      this.process.kill();
      await gone;
    }
  }

  tab(name: string) {
    return this.page.getByRole("navigation").getByRole("button", { name, exact: true }).click();
  }
}

export const test = base.extend<Size & { app: App; page: Page }>({
  size: [{ width: 1280, height: 800 }, { option: true }],
  app: async ({ size }, use) => {
    const app = new App(await mkdtemp(path.join(tmpdir(), "godzilla-e2e-")), size);
    await use(app);
    await app.close();
    // WebView2 lets go of its files a moment after the app closes.
    await rm(app.dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }).catch(() => {});
    expect(app.errors).toEqual([]);
  },
  page: async ({ app }, use) => {
    await use(await app.open());
  },
});

export { expect };

export async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

function freePort(): Promise<number> {
  return new Promise((done) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => done(port));
    });
  });
}
