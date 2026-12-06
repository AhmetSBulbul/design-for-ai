import {
  AiProviderId,
  CanvasAction,
  Platform,
  Project,
  ProjectSummary,
  ProviderStatus,
} from '@design-for-ai/shared';

export async function fetchProviders(): Promise<ProviderStatus[]> {
  const res = await fetch('/api/providers');
  if (!res.ok) throw new Error('Sağlayıcılar alınamadı');
  const data = (await res.json()) as { providers: ProviderStatus[] };
  return data.providers;
}

export async function fetchProjects(): Promise<ProjectSummary[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new Error('Projeler listelenemedi');
  const data = (await res.json()) as { projects: ProjectSummary[] };
  return data.projects;
}

export async function fetchProject(slug: string): Promise<Project> {
  const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error('Proje yüklenemedi');
  const data = (await res.json()) as { project: Project };
  return data.project;
}

export async function createProjectApi(input: {
  name: string;
  description?: string;
  platform?: Platform;
  starter?: boolean;
}): Promise<Project> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Proje oluşturulamadı');
  }
  const data = (await res.json()) as { project: Project };
  return data.project;
}

export async function saveProjectApi(slug: string, project: Project): Promise<Project> {
  const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(project),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Proje kaydedilemedi');
  }
  const data = (await res.json()) as { project: Project };
  return data.project;
}

export async function deleteProjectApi(slug: string): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Proje silinemedi');
}

export async function fetchProjectExport(slug: string): Promise<{
  markdown: string;
  json: string;
  exportDir: string;
}> {
  const res = await fetch(`/api/projects/${encodeURIComponent(slug)}/export`);
  if (!res.ok) throw new Error('Export oluşturulamadı');
  return (await res.json()) as { markdown: string; json: string; exportDir: string };
}

export interface StreamAiChatParams {
  provider: AiProviderId;
  message: string;
  project: Project;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  onStatus: (status: string) => void;
  onDelta: (delta: string) => void;
  onDone: (payload: { message: string; actions: CanvasAction[]; parseWarning?: string }) => void;
  onError: (error: string) => void;
  signal?: AbortSignal;
}

export async function streamAiChat(params: StreamAiChatParams): Promise<void> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: params.provider,
      message: params.message,
      project: params.project,
      history: params.history,
    }),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    params.onError(err.error ?? `Sunucu hatası (${res.status})`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let currentEvent = 'message';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';

    for (const part of parts) {
      const lines = part.split('\n');
      let eventName = currentEvent;
      const dataLines: string[] = [];

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }

      const rawData = dataLines.join('\n');
      if (!rawData) continue;

      try {
        const parsed = JSON.parse(rawData) as Record<string, unknown>;
        if (eventName === 'status' && typeof parsed.status === 'string') {
          params.onStatus(parsed.status);
        } else if (eventName === 'delta' && typeof parsed.delta === 'string') {
          params.onDelta(parsed.delta);
        } else if (eventName === 'done') {
          params.onDone({
            message: String(parsed.message ?? ''),
            actions: (parsed.actions as CanvasAction[]) ?? [],
            parseWarning:
              typeof parsed.parseWarning === 'string' ? parsed.parseWarning : undefined,
          });
        } else if (eventName === 'error') {
          params.onError(String(parsed.error ?? 'Bilinmeyen AI hatası'));
        }
      } catch {
        // Ignore malformed SSE chunk
      }
      currentEvent = 'message';
    }
  }
}
