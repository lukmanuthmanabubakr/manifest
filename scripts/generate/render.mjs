import puppeteer from 'puppeteer';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

// Renders each { html, out } job to a PDF using one shared browser.
export async function renderPdfs(jobs) {
  const browser = await puppeteer.launch();
  try {
    for (const { html, out } of jobs) {
      await mkdir(path.dirname(out), { recursive: true });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      await page.pdf({ path: out, format: 'A4', printBackground: true });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}