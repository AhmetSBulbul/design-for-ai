import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import {
  AiProviderIdSchema,
  LocaleSchema,
  PlatformSchema,
  ProjectSchema,
} from '@design-for-ai/shared';
import {
  createProject,
  deleteProject,
  exportProjectFiles,
  getDataRoot,
  getProject,
  listProjects,
  saveProject,
} from './storage.js';
import { getProvider, listProviders } from './providers/registry.js';
import { buildCompanionPrompt, extractCanvasActions } from './ai/promptBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIST_DIR = path.resolve(__dirname, '../../web/dist');

const app = new Hono();

app.use(
  '/api/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
  }),
);

app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    dataDir: getDataRoot(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/providers', async (c) => {
  const providers = await listProviders();
  return c.json({ providers });
});

app.get('/api/projects', async (c) => {
  const projects = await listProjects();
  return c.json({ projects });
});

const CreateProjectBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  platform: PlatformSchema.optional(),
  starter: z.boolean().optional(),
  locale: LocaleSchema.optional(),
});

app.post('/api/projects', async (c) => {
  const body = await c.req.json();
  const parsed = CreateProjectBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid project payload', issues: parsed.error.issues }, 400);
  }
  const project = await createProject(parsed.data);
  return c.json({ project }, 201);
});

app.get('/api/projects/:slug', async (c) => {
  const slug = c.req.param('slug');
  try {
    const project = await getProject(slug);
    if (!project) return c.json({ error: 'Project not found' }, 404);
    return c.json({ project });
  } catch (err: unknown) {
    return c.json({ error: (err as Error).message }, 400);
  }
});

app.put('/api/projects/:slug', async (c) => {
  const slug = c.req.param('slug');
  try {
    const body = await c.req.json();
    const project = await saveProject(slug, body);
    return c.json({ project });
  } catch (err: unknown) {
    return c.json({ error: (err as Error).message }, 400);
  }
});

app.delete('/api/projects/:slug', async (c) => {
  const slug = c.req.param('slug');
  try {
    const deleted = await deleteProject(slug);
    if (!deleted) return c.json({ error: 'Project not found' }, 404);
    return c.json({ ok: true });
  } catch (err: unknown) {
    return c.json({ error: (err as Error).message }, 400);
  }
});

app.get('/api/projects/:slug/export', async (c) => {
  const slug = c.req.param('slug');
  try {
    const exported = await exportProjectFiles(slug);
    if (!exported) return c.json({ error: 'Project not found' }, 404);
    return c.json(exported);
  } catch (err: unknown) {
    return c.json({ error: (err as Error).message }, 400);
  }
});

const AiChatBodySchema = z.object({
  provider: AiProviderIdSchema.default('agy'),
  message: z.string().min(1),
  project: ProjectSchema,
  locale: LocaleSchema.optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .optional(),
});

app.post('/api/ai/chat', async (c) => {
  const body = await c.req.json();
  const parsed = AiChatBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid chat request', issues: parsed.error.issues }, 400);
  }

  const provider = getProvider(parsed.data.provider);
  if (!provider) {
    return c.json({ error: `Provider not supported in v1: ${parsed.data.provider}` }, 400);
  }

  const prompt = buildCompanionPrompt({
    project: parsed.data.project,
    message: parsed.data.message,
    locale: parsed.data.locale,
    history: parsed.data.history,
  });

  return streamSSE(c, async (stream) => {
    const abortController = new AbortController();
    stream.onAbort(() => {
      abortController.abort();
    });

    try {
      const rawOutput = await provider.runPrompt(
        prompt,
        {
          onStatus: (status) => {
            void stream.writeSSE({
              event: 'status',
              data: JSON.stringify({ status }),
            });
          },
          onDelta: (delta) => {
            void stream.writeSSE({
              event: 'delta',
              data: JSON.stringify({ delta }),
            });
          },
        },
        abortController.signal,
      );

      const { displayMessage, actions, parseWarning } = extractCanvasActions(rawOutput);
      await stream.writeSSE({
        event: 'done',
        data: JSON.stringify({
          message: displayMessage,
          actions,
          parseWarning,
        }),
      });
    } catch (err: unknown) {
      await stream.writeSSE({
        event: 'error',
        data: JSON.stringify({
          error: (err as Error).message,
        }),
      });
    }
  });
});

// Serve built web frontend in production mode
if (fs.existsSync(WEB_DIST_DIR)) {
  const staticRoot = path.relative(process.cwd(), WEB_DIST_DIR).replace(/\\/g, '/');
  app.use('/*', serveStatic({ root: staticRoot }));
  app.get('*', (c) => {
    const html = fs.readFileSync(path.join(WEB_DIST_DIR, 'index.html'), 'utf-8');
    return c.html(html);
  });
}

const port = Number(process.env.PORT ?? 3001);
console.log(`[design-for-ai] Server running on http://localhost:${port}`);
console.log(`[design-for-ai] Projects dir: ${getDataRoot()}`);

serve({
  fetch: app.fetch,
  port,
});
