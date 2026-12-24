// icon.svg to PNG. Run: NODE_PATH=$(npm root -g) node scripts/render-icons.cjs
// The 128 one has 16 px of clear space around 96 px of artwork, as the Chrome Web Store asks.
const { chromium } = require("playwright");
const { readFileSync } = require("fs");
const icons = `${__dirname}/../extension/icons`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const svg = readFileSync(`${icons}/icon.svg`, "utf8");
  for (const size of [16, 32, 48, 128]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body{margin:0;padding:${size === 128 ? 16 : 0}px}svg{display:block;width:100%}</style>${svg}`);
    await page.screenshot({ path: `${icons}/icon-${size}.png`, omitBackground: true });
  }
  await browser.close();
})();
