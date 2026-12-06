import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const isWindows = process.platform === 'win32';

export function buildEnhancedPath(): string {
  const home = os.homedir();
  const rawPath = process.env.PATH ?? process.env.Path ?? '';
  const current = rawPath.split(path.delimiter).filter(Boolean);

  const extraDirs = isWindows
    ? [
        process.env.APPDATA ? path.join(process.env.APPDATA, 'npm') : '',
        process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Programs') : '',
        path.join(home, '.local', 'bin'),
        path.join(home, '.antigravity', 'bin'),
        path.join(home, '.volta', 'bin'),
        path.join(home, 'scoop', 'shims'),
      ].filter(Boolean)
    : [
        '/opt/homebrew/bin',
        '/usr/local/bin',
        path.join(home, '.local', 'bin'),
        path.join(home, '.antigravity', 'bin'),
        path.join(home, '.npm-global', 'bin'),
        path.join(home, '.volta', 'bin'),
        path.join(home, '.asdf', 'shims'),
      ];

  return Array.from(new Set([...current, ...extraDirs])).join(path.delimiter);
}

function getCandidateNames(binaryName: string): string[] {
  if (!isWindows) {
    return [binaryName];
  }
  const hasExt = /\.[a-z0-9]+$/i.test(binaryName);
  if (hasExt) {
    return [binaryName];
  }
  // Prefer native executables and npm .cmd wrappers on Windows
  const rawExt = process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM';
  const exts = rawExt
    .split(';')
    .map((ext) => ext.trim().toLowerCase())
    .filter(Boolean);
  const orderedExts = Array.from(new Set(['.exe', '.cmd', '.bat', ...exts]));
  return [...orderedExts.map((ext) => `${binaryName}${ext}`), binaryName];
}

export async function resolveBinary(binaryName: string): Promise<string | null> {
  const searchPaths = buildEnhancedPath().split(path.delimiter).filter(Boolean);
  const candidates = getCandidateNames(binaryName);
  const accessMode = isWindows ? fs.constants.F_OK : fs.constants.X_OK;

  for (const dir of searchPaths) {
    for (const name of candidates) {
      const candidate = path.join(dir, name);
      try {
        await fs.access(candidate, accessMode);
        const stat = await fs.stat(candidate);
        if (stat.isFile()) {
          return candidate;
        }
      } catch {
        // Continue searching
      }
    }
  }
  return null;
}
