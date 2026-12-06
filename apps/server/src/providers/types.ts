import { AiProviderId, ProviderStatus } from '@design-for-ai/shared';

export interface CliStreamCallbacks {
  onDelta: (text: string) => void;
  onStatus?: (status: string) => void;
}

export interface CliProvider {
  readonly id: AiProviderId;
  readonly name: string;
  readonly command: string;
  readonly supportedInV1: boolean;
  getStatus(): Promise<ProviderStatus>;
  runPrompt(
    prompt: string,
    callbacks: CliStreamCallbacks,
    signal?: AbortSignal,
  ): Promise<string>;
}
