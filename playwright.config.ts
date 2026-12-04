import { defineConfig } from "@playwright/test";

// Override when port 3000 is taken by something else: PLAYWRIGHT_PORT=3200
const port = process.env.PLAYWRIGHT_PORT ?? "3000";
const url = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests",
  use: { baseURL: url, channel: "chrome" },
  webServer: {
    command: `npm start -- --port ${port}`,
    url,
    reuseExistingServer: !process.env.CI,
  },
});
