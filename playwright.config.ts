import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// lets a sandbox with a preinstalled browser skip `playwright install`
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    launchOptions: {
      executablePath,
      // the sky is WebGL; without a GPU (CI) Chromium only draws it in software when asked
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // e2e runs against the production build (`npm run build` first) so it
  // catches what a dependency update breaks in the real output, not just in
  // dev. `serve` is Vercel's static server: like Vercel it serves
  // contact/index.html at /contact and 404.html for unknown paths
  webServer: {
    command: `npx serve build/client --listen ${PORT} --no-request-logging`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
