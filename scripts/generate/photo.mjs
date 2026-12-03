import sharp from 'sharp';

const DESK = '#8a7b6a';
const WIDTH = 1500;
const PAD = 120;

// Turns a clean page image into something that looks like a phone photo.
export async function toPhoto(png) {
  const tilted = await sharp(png)
    .resize({ width: WIDTH })
    .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, background: DESK })
    .affine([[1, 0.04], [0.015, 1]], { background: DESK })
    .rotate(2, { background: DESK })
    .blur(0.5)
    .modulate({ brightness: 0.94 })
    .toBuffer();

  // Grain must match the final size, so measure it after the steps above.
  const { width, height } = await sharp(tilted).metadata();
  const grain = await sharp({
    create: { width, height, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 25 } },
  })
    .png()
    .toBuffer();

  return sharp(tilted)
    .composite([{ input: grain, blend: 'soft-light' }])
    .jpeg({ quality: 78 })
    .toBuffer();
}