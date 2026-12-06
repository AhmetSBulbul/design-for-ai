import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export function buildEnhancedPath(): string {
  const home = os.homedir();
  const extraDirs = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    path.join(home, '.local', 'bin'),
    path.join(home, '.npm-global', 'bin'),
    path.join(home, '.volta', 'bin'),
    path.join(home, '.asdf', 'shims'),
  ];
  const current = process.env.PATH ? process.env.PATH.split(path.delimiter) : [];
  const merged = Array.from(new Set([...current, ...extraDirs]));
  return merged.join(path.delimiter);
}

export async function resolveBinary(binaryName: string): Promise<string | null> {
  const searchPaths = buildEnhancedPath().split(path.delimiter).filter(Boolean);
  for (const dir of searchPaths) {
    const candidate = path.join(dir, binaryName);
    try {
      await fs.access(candidate, fs.constants.X_OK);
      return candidate;
    } catch {
      // continue searching
    }
  }
  return null;
}
