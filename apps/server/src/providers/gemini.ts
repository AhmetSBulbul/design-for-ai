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
      // already exited
    }
  }
}

export class GeminiCliProvider implements CliProvider {
  readonly id = 'gemini' as const;
  readonly name = 'Gemini CLI';
  readonly command = 'gemini';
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
      throw new Error('Gemini CLI bulunamadı (`gemini` PATH içinde değil).');
    }

    callbacks.onStatus?.('Gemini CLI başlatılıyor...');

    return new Promise<string>((resolve, reject) => {
      const child = spawn(
        binPath,
        [
          '--output-format=stream-json',
          '--allowed-mcp-server-names=__none__',
          '-p',
          prompt,
        ],
        {
          detached: true,
          env: {
            ...process.env,
            PATH: buildEnhancedPath(),
            NO_BROWSER: 'true',
            CI: 'true',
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
        finishReject(new Error('İstek iptal edildi.'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      const timeoutId = setTimeout(() => {
        finishReject(
          new Error(
            'Gemini CLI zaman aşımına uğradı (120sn). Terminalde `gemini` oturumunun açık olduğunu kontrol et.',
          ),
        );
      }, 120_000);

      const checkAuthPrompt = (text: string): boolean => {
        if (
          text.includes('Please visit the following URL to authorize') ||
          text.includes('Enter the authorization code')
        ) {
          finishReject(
            new Error(
              'Gemini CLI oturumu açık değil veya süresi dolmuş. Terminalde `gemini` yazıp Google hesabınla giriş yaptıktan sonra tekrar dene.',
            ),
          );
          return true;
        }
        return false;
      };

      const handleLine = (rawLine: string) => {
        if (checkAuthPrompt(rawLine)) return;
        const line = rawLine.trim();
        if (!line) return;

        try {
          const parsed = JSON.parse(line) as Record<string, unknown>;
          sawStructuredOutput = true;

          if (parsed.type === 'init') {
            callbacks.onStatus?.('Gemini yanıt üretiyor...');
            return;
          }

          if (parsed.type === 'message' && parsed.role === 'assistant') {
            const chunk = typeof parsed.content === 'string' ? parsed.content : '';
            if (chunk) {
              if (parsed.delta) {
                fullText += chunk;
                callbacks.onDelta(chunk);
              } else if (!fullText) {
                fullText = chunk;
                callbacks.onDelta(chunk);
              }
            }
            return;
          }

          if (parsed.type === 'result' && typeof parsed.response === 'string' && !fullText) {
            fullText = parsed.response;
            callbacks.onDelta(parsed.response);
            return;
          }

          if (parsed.type === 'error' && typeof parsed.message === 'string') {
            stderrBuffer += `\n${parsed.message}`;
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
        const chunk = data.toString('utf-8');
        if (checkAuthPrompt(chunk)) return;
        stdoutBuffer += chunk;
        const lines = stdoutBuffer.split(/\r?\n/);
        stdoutBuffer = lines.pop() ?? '';
        for (const line of lines) {
          handleLine(line);
        }
      });

      child.stderr.on('data', (data: Buffer) => {
        const chunk = data.toString('utf-8');
        if (checkAuthPrompt(chunk)) return;
        stderrBuffer += chunk;
      });

      child.on('error', (err) => {
        finishReject(new Error(`Gemini CLI çalıştırılamadı: ${err.message}`));
      });

      child.on('close', (code) => {
        if (settled) return;
        if (stdoutBuffer.trim()) {
          handleLine(stdoutBuffer);
        }
        if (settled) return;
        if (code !== 0 && !fullText.trim()) {
          const detail = stderrBuffer.trim().slice(0, 400) || `çıkış kodu ${code}`;
          finishReject(new Error(`Gemini CLI hata verdi: ${detail}`));
          return;
        }
        finishResolve(fullText.trim());
      });
    });
  }
}
