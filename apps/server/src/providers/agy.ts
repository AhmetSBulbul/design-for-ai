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

export class AntigravityCliProvider implements CliProvider {
  readonly id = 'agy' as const;
  readonly name = 'Antigravity CLI (agy)';
  readonly command = 'agy';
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
      throw new Error('Antigravity CLI not found (`agy` is not in PATH).');
    }

    callbacks.onStatus?.('starting');

    return new Promise<string>((resolve, reject) => {
      const child = spawn(
        binPath,
        [
          '-p',
          prompt,
          '--output-format',
          'stream-json',
          '--disable-slash-commands',
          '--mode',
          'plan',
          '--print-timeout',
          '120s',
        ],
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
        finishReject(new Error('Antigravity CLI timed out after 125s.'));
      }, 125_000);

      const handleLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line) return;

        try {
          const parsed = JSON.parse(line) as Record<string, unknown>;
          sawStructuredOutput = true;

          if (parsed.event === 'init') {
            callbacks.onStatus?.('generating');
            return;
          }

          if (
            parsed.event === 'step_update' &&
            parsed.step_update &&
            typeof parsed.step_update === 'object'
          ) {
            const step = parsed.step_update as {
              step_type?: string;
              text_delta?: string;
            };
            if (
              step.step_type === 'agent_response' &&
              typeof step.text_delta === 'string' &&
              step.text_delta
            ) {
              fullText += step.text_delta;
              callbacks.onDelta(step.text_delta);
            }
            return;
          }

          if (parsed.event === 'result' && parsed.result && typeof parsed.result === 'object') {
            const res = parsed.result as {
              status?: string;
              response?: string;
              error?: string;
            };
            if (res.status && res.status !== 'SUCCESS' && res.error) {
              stderrBuffer += `\n${res.error}`;
            } else if (typeof res.response === 'string' && !fullText) {
              fullText = res.response;
              callbacks.onDelta(res.response);
            }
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
        finishReject(new Error(`Failed to spawn Antigravity CLI: ${err.message}`));
      });

      child.on('close', (code) => {
        if (settled) return;
        if (stdoutBuffer.trim()) {
          handleLine(stdoutBuffer);
        }
        if (settled) return;
        if (code !== 0 && !fullText.trim()) {
          const detail = stderrBuffer.trim().slice(0, 400) || `exit code ${code}`;
          finishReject(new Error(`Antigravity CLI failed: ${detail}`));
          return;
        }
        finishResolve(fullText.trim());
      });
    });
  }
}
