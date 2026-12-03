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

export async function renderPng(html) {
  const browser = await puppeteer.launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.addStyleTag({ content: 'body { margin: 0; padding: 68px; background: #fff; }' });
    return await page.screenshot({ type: 'png' });
  } finally {
    await browser.close();
  }
}