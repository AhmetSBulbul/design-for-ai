import { spawn } from 'node:child_process';
import { ProviderStatus } from '@design-for-ai/shared';
import { buildEnhancedPath, resolveBinary } from './resolveBinary.js';
import { CliProvider, CliStreamCallbacks } from './types.js';

function killProcessGroup(pid: number | undefined) {
  if (!pid) return;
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

export class ClaudeCodeProvider implements CliProvider {
  readonly id = 'claude' as const;
  readonly name = 'Claude Code';
  readonly command = 'claude';
  readonly supportedInV1 = true;

  async getStatus(): Promise<ProviderStatus> {
    const binPath = await resolveBinary(this.command);
    return {
      id: this.id,
      name: this.name,
      command: this.command,
      available: Boolean(binPath),
      supportedInV1: this.supportedInV1,
      path: binPath,
    };
  }

  async runPrompt(
    prompt: string,
    callbacks: CliStreamCallbacks,
    signal?: AbortSignal,
  ): Promise<string> {
    const binPath = await resolveBinary(this.command);
    if (!binPath) {
      throw new Error('Claude Code CLI not found (`claude` is not in PATH).');
    }

    callbacks.onStatus?.('starting');

    return new Promise<string>((resolve, reject) => {
      const child = spawn(
        binPath,
        ['-p', prompt, '--output-format', 'stream-json', '--verbose'],
        {
          detached: true,
          env: {
            ...process.env,
            PATH: buildEnhancedPath(),
          },
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      );

      let fullText = '';
      let stdoutBuffer = '';
      let stderrBuffer = '';
      let sawStructuredOutput = false;
      let settled = false;

      const finishReject = (err: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);
        killProcessGroup(child.pid);
        reject(err);
      };

      const finishResolve = (text: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        signal?.removeEventListener('abort', onAbort);
        resolve(text);
      };

      const onAbort = () => {
        finishReject(new Error('Request aborted.'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      const timeoutId = setTimeout(() => {
        finishReject(new Error('Claude Code CLI timed out after 120s.'));
      }, 120_000);

      const handleLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line) return;

        try {
          const parsed = JSON.parse(line) as Record<string, unknown>;
          sawStructuredOutput = true;

          if (parsed.type === 'system') {
            callbacks.onStatus?.('generating');
            return;
          }

          if (
            parsed.type === 'assistant' &&
            parsed.message &&
            typeof parsed.message === 'object'
          ) {
            const msg = parsed.message as { content?: Array<{ type?: string; text?: string }> };
            const textParts = (msg.content ?? [])
              .filter((c) => c.type === 'text' && typeof c.text === 'string')
              .map((c) => c.text as string)
              .join('');
            if (textParts) {
              const delta = textParts.startsWith(fullText)
                ? textParts.slice(fullText.length)
                : textParts;
              if (delta) {
                fullText += delta;
                callbacks.onDelta(delta);
              }
            }
            return;
          }

          if (parsed.type === 'result' && typeof parsed.result === 'string' && !fullText) {
            fullText = parsed.result;
            callbacks.onDelta(parsed.result);
          }
        } catch {
          if (!sawStructuredOutput) {
            const chunk = `${rawLine}\n`;
            fullText += chunk;
            callbacks.onDelta(chunk);
          }
        }
      };

      child.stdout.on('data', (data: Buffer) => {
        stdoutBuffer += data.toString('utf-8');
        const lines = stdoutBuffer.split(/\r?\n/);
        stdoutBuffer = lines.pop() ?? '';
        for (const line of lines) {
          handleLine(line);
        }
      });

      child.stderr.on('data', (data: Buffer) => {
        stderrBuffer += data.toString('utf-8');
      });

      child.on('error', (err) => {
        finishReject(new Error(`Failed to spawn Claude Code CLI: ${err.message}`));
      });

      child.on('close', (code) => {
        if (settled) return;
        if (stdoutBuffer.trim()) {
          handleLine(stdoutBuffer);
        }
        if (settled) return;
        if (code !== 0 && !fullText.trim()) {
          const detail = stderrBuffer.trim().slice(0, 400) || `exit code ${code}`;
          finishReject(new Error(`Claude Code CLI failed: ${detail}`));
          return;
        }
        finishResolve(fullText.trim());
      });
    });
  }
}
