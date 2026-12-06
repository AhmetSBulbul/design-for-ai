import { AiProviderId, ProviderStatus } from '@design-for-ai/shared';
import { ClaudeCodeProvider } from './claude.js';
import { GeminiCliProvider } from './gemini.js';
import { resolveBinary } from './resolveBinary.js';
import { CliProvider } from './types.js';

const v1Providers: Record<'gemini' | 'claude', CliProvider> = {
  gemini: new GeminiCliProvider(),
  claude: new ClaudeCodeProvider(),
};

export function getProvider(id: AiProviderId): CliProvider | null {
  if (id === 'gemini' || id === 'claude') {
    return v1Providers[id];
  }
  return null;
}

export async function listProviders(): Promise<ProviderStatus[]> {
  const [gemini, claude, codexPath] = await Promise.all([
    v1Providers.gemini.getStatus(),
    v1Providers.claude.getStatus(),
    resolveBinary('codex'),
  ]);

  return [
    gemini,
    claude,
    {
      id: 'codex',
      name: 'Codex CLI (v1.5)',
      command: 'codex',
      available: Boolean(codexPath),
      supportedInV1: false,
      path: codexPath,
    },
  ];
}
