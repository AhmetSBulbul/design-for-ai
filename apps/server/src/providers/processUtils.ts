import { ChildProcess, spawn } from 'node:child_process';
import { buildEnhancedPath } from './resolveBinary.js';

const isWindows = process.platform === 'win32';

/**
 * Spawns a local CLI binary cleanly across macOS, Linux, and Windows.
 * Uses detached process groups on POSIX and hidden console windows on Windows.
 */
export function spawnCliProcess(
  binPath: string,
  args: string[],
  extraEnv?: Record<string, string>,
): ChildProcess {
  const isBatchScript = isWindows && /\.(cmd|bat)$/i.test(binPath);
  const enhancedPath = buildEnhancedPath();

  return spawn(binPath, args, {
    detached: !isWindows,
    windowsHide: true,
    shell: isBatchScript,
    env: {
      ...process.env,
      PATH: enhancedPath,
      ...(isWindows ? { Path: enhancedPath } : {}),
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * Terminates the spawned CLI process and any grandchild processes across platforms.
 */
export function killProcessTree(pid: number | undefined): void {
  if (!pid) return;

  if (isWindows) {
    try {
      const killer = spawn('taskkill', ['/pid', String(pid), '/t', '/f'], {
        stdio: 'ignore',
        windowsHide: true,
      });
      killer.unref();
    } catch {
      try {
        process.kill(pid);
      } catch {
        // Process already exited
      }
    }
    return;
  }

  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // Process already exited
    }
  }
}
