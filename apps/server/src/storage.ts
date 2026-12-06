import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Project,
  ProjectSchema,
  ProjectSummary,
  createEmptyProject,
  createStarterProject,
  exportProjectToJson,
  exportProjectToMarkdown,
  slugify,
  Locale,
  Platform,
} from '@design-for-ai/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

export function getDataRoot(): string {
  return process.env.DESIGN_FOR_AI_DATA_DIR
    ? path.resolve(process.env.DESIGN_FOR_AI_DATA_DIR)
    : path.join(REPO_ROOT, 'data', 'projects');
}

function assertSafeSlug(slug: string): string {
  const cleaned = slug.trim();
  if (!cleaned || !/^[a-z0-9-]+$/.test(cleaned)) {
    throw new Error(`Invalid project slug: ${slug}`);
  }
  return cleaned;
}

export function getProjectDir(slug: string): string {
  return path.join(getDataRoot(), assertSafeSlug(slug));
}

async function ensureDataRoot(): Promise<void> {
  await fs.mkdir(getDataRoot(), { recursive: true });
}

async function writeProjectExports(slug: string, project: Project): Promise<string> {
  const exportDir = path.join(getProjectDir(slug), 'exports');
  await fs.mkdir(exportDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(exportDir, 'flow.md'), exportProjectToMarkdown(project), 'utf-8'),
    fs.writeFile(path.join(exportDir, 'flow.json'), exportProjectToJson(project), 'utf-8'),
  ]);
  return exportDir;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  await ensureDataRoot();
  const entries = await fs.readdir(getDataRoot(), { withFileTypes: true });
  const summaries: ProjectSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const filePath = path.join(getDataRoot(), entry.name, 'project.json');
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const project = ProjectSchema.parse(JSON.parse(raw));
      summaries.push({
        id: project.id,
        slug: project.slug,
        name: project.name,
        description: project.description,
        platform: project.platform,
        updatedAt: project.updatedAt,
        screenCount: Object.keys(project.screens).length,
        groupCount: project.flowGroups.length,
        openQuestionCount: project.notes.filter((n) => n.status === 'open_question').length,
      });
    } catch {
      // Skip malformed directories cleanly
    }
  }

  return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProject(slug: string): Promise<Project | null> {
  const filePath = path.join(getProjectDir(slug), 'project.json');
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return ProjectSchema.parse(JSON.parse(raw));
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return null;
    }
    throw err;
  }
}

export async function createProject(params: {
  name: string;
  description?: string;
  platform?: Platform;
  starter?: boolean;
  locale?: Locale;
}): Promise<Project> {
  await ensureDataRoot();
  const baseSlug = slugify(params.name);
  let slug = baseSlug;
  let suffix = 2;

  while (true) {
    try {
      await fs.access(path.join(getDataRoot(), slug));
      slug = `${baseSlug}-${suffix++}`;
    } catch {
      break;
    }
  }

  const project = params.starter
    ? createStarterProject({ ...params, slug })
    : createEmptyProject({ ...params, slug });

  await saveProject(slug, project);
  return project;
}

export async function saveProject(slug: string, data: Project): Promise<Project> {
  const safeSlug = assertSafeSlug(slug);
  const validated = ProjectSchema.parse({
    ...data,
    slug: safeSlug,
    updatedAt: new Date().toISOString(),
  });
  const dir = getProjectDir(safeSlug);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'project.json'), JSON.stringify(validated, null, 2), 'utf-8');
  await writeProjectExports(safeSlug, validated);
  return validated;
}

export async function deleteProject(slug: string): Promise<boolean> {
  const dir = getProjectDir(slug);
  try {
    await fs.rm(dir, { recursive: true, force: false });
    return true;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return false;
    }
    throw err;
  }
}

export async function exportProjectFiles(slug: string): Promise<{
  markdown: string;
  json: string;
  exportDir: string;
} | null> {
  const project = await getProject(slug);
  if (!project) return null;
  const exportDir = await writeProjectExports(slug, project);
  return {
    markdown: exportProjectToMarkdown(project),
    json: exportProjectToJson(project),
    exportDir,
  };
}
