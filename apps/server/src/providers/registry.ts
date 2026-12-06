import { AiProviderId, ProviderStatus } from '@design-for-ai/shared';
import { AntigravityCliProvider } from './agy.js';
import { ClaudeCodeProvider } from './claude.js';
import { resolveBinary } from './resolveBinary.js';
import { CliProvider } from './types.js';

const v1Providers: Record<'agy' | 'claude', CliProvider> = {
  agy: new AntigravityCliProvider(),
  claude: new ClaudeCodeProvider(),
};

export function getProvider(id: AiProviderId): CliProvider | null {
  if (id === 'agy' || id === 'claude') {
    return v1Providers[id];
  }
  return null;
}

export async function listProviders(): Promise<ProviderStatus[]> {
  const [agy, claude, codexPath] = await Promise.all([
    v1Providers.agy.getStatus(),
    v1Providers.claude.getStatus(),
    resolveBinary('codex'),
  ]);

  return [
    agy,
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
