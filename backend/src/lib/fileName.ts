import path from 'node:path';

const MAX_LENGTH = 100;

export function cleanFileName(raw: string): string {
  // Windows clients can send backslash paths, so normalise before taking the base name
  const base = path.posix.basename(raw.replace(/\\/g, '/'));
  const cleaned = base
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}._ -]/gu, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+/, '') // no hidden files or ".."
    .trim();

  const fullExt = path.extname(cleaned);
  const stem = cleaned.slice(0, cleaned.length - fullExt.length);
  const ext = fullExt.slice(0, 10);
  return `${stem.slice(0, MAX_LENGTH - ext.length).trim() || 'file'}${ext}`;
}