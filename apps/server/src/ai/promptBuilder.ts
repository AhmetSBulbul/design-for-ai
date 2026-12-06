import { CanvasAction, CanvasActionBatchSchema, Locale, Project } from '@design-for-ai/shared';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

function summarizeProjectForPrompt(project: Project): string {
  const compact = {
    name: project.name,
    platform: project.platform,
    description: project.description,
    flowGroups: project.flowGroups.map((g) => ({
      id: g.id,
      title: g.title,
      color: g.color,
    })),
    screens: Object.values(project.screens).map((s) => ({
      id: s.id,
      name: s.name,
      platform: s.platform,
      route: s.route,
      blocks: s.blocks.map((b) => ({
        id: b.id,
        type: b.type,
        label: b.label,
        componentId: b.componentId ?? undefined,
      })),
    })),
    placements: project.placements.map((p) => ({
      id: p.id,
      screenId: p.screenId,
      groupId: p.groupId ?? null,
      stateLabel: p.stateLabel,
    })),
    edges: project.edges.map((e) => ({
      id: e.id,
      sourcePlacementId: e.sourcePlacementId,
      sourceBlockId: e.sourceBlockId ?? undefined,
      targetPlacementId: e.targetPlacementId,
      label: e.label,
      style: e.style,
    })),
    components: project.components.map((c) => ({
      id: c.id,
      name: c.name,
      baseBlockType: c.baseBlockType,
    })),
    openQuestions: project.notes
      .filter((n) => n.status === 'open_question')
      .map((n) => ({
        id: n.id,
        title: n.title,
        content: n.content,
        targetType: n.targetType,
        targetId: n.targetId,
      })),
  };

  return JSON.stringify(compact, null, 2);
}

export function buildCompanionPrompt(params: {
  project: Project;
  message: string;
  locale?: Locale;
  history?: ChatTurn[];
}): string {
  const recentHistory = (params.history ?? []).slice(-6);
  const historyText =
    recentHistory.length > 0
      ? recentHistory
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n')
      : '(First message)';

  const languageHint =
    params.locale === 'tr'
      ? 'Respond in Turkish (matching the user prompt language) and use Turkish labels for new screens/blocks unless the user writes in English.'
      : 'Respond in English (or match the exact language of the user prompt).';

  return `You are the built-in UI Wireframe & User Flow assistant inside "Design for AI".
IMPORTANT: Do NOT call any filesystem, terminal, browser, or external tools. Output text and structured JSON canvas actions only.

Help the user plan user flows, screens, simple wireframe UI blocks, reusable components, transitions, and unresolved open questions.

Response format:
1. Start with a short, scannable bulleted summary. ${languageHint}
2. Whenever canvas changes are needed (adding/updating flow groups, screens, blocks, edges, components, or notes), append ONE valid fenced JSON block at the VERY END of your reply:

\`\`\`json:canvas-actions
{
  "actions": [
    ...
  ]
}
\`\`\`

Supported action types:
- { "type": "add_flow_group", "id": "grp-...", "title": "...", "description": "...", "color": "blue|emerald|amber|violet|rose|slate" }
- { "type": "add_component", "id": "cmp-...", "name": "ProductCard", "baseBlockType": "card", "description": "...", "propsHint": "title, price" }
- { "type": "add_screen", "screenId": "scr-...", "placementId": "pl-...", "name": "...", "platform": "mobile|web", "route": "/...", "description": "...", "groupId": "grp-...", "blocks": [{ "id": "blk-...", "type": "header|nav|sidebar|button|input|card|list|modal|text|image|badge|state|section", "label": "...", "description": "...", "componentId": "cmp-..." }] }
- { "type": "add_screen_instance", "placementId": "pl-...", "screenId": "scr-...", "groupId": "grp-...", "stateLabel": "Error State", "instanceNote": "..." }
- { "type": "add_block", "screenId": "scr-...", "blockId": "blk-...", "blockType": "button|input|...", "label": "...", "description": "..." }
- { "type": "connect_flow", "sourcePlacementId": "pl-...", "sourceBlockId": "blk-...", "targetPlacementId": "pl-...", "label": "Auth success", "style": "solid|dashed" }
- { "type": "add_note", "title": "...", "content": "...", "status": "open_question|note", "targetType": "screen|group|canvas", "targetId": "scr-...|grp-..." }
- { "type": "resolve_note", "noteId": "note-...", "resolution": "..." }

Rules:
- Organize related journeys inside Flow Groups.
- Reuse existing screens across flows via \`add_screen_instance\` instead of duplicating screens.
- Reuse existing Reusable Components by setting \`componentId\` on matching blocks.
- Omit x/y coordinates; layout is computed automatically.
- Capture undecided product choices with \`add_note\` using \`status: "open_question"\`.
- If the user is only asking a question or brainstorming without canvas edits, omit the JSON block.

CURRENT PROJECT STATE:
${summarizeProjectForPrompt(params.project)}

CHAT HISTORY:
${historyText}

NEW USER MESSAGE:
${params.message}`;
}

export function extractCanvasActions(fullText: string): {
  displayMessage: string;
  actions: CanvasAction[];
  parseWarning?: string;
} {
  const taggedRegex = /```json:canvas-actions\s*([\s\S]*?)```/i;
  const fallbackRegex = /```json\s*(\{[\s\S]*?"actions"[\s\S]*?\})\s*```/i;

  const match = fullText.match(taggedRegex) ?? fullText.match(fallbackRegex);
  if (!match) {
    return {
      displayMessage: fullText.trim(),
      actions: [],
    };
  }

  const rawJson = match[1].trim();
  const displayMessage = fullText.replace(match[0], '').trim();

  try {
    const parsed = JSON.parse(rawJson);
    const validated = CanvasActionBatchSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        displayMessage,
        actions: [],
        parseWarning: validated.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; '),
      };
    }
    return {
      displayMessage,
      actions: validated.data.actions,
    };
  } catch (err: unknown) {
    return {
      displayMessage: displayMessage || fullText.trim(),
      actions: [],
      parseWarning: `JSON parse error: ${(err as Error).message}`,
    };
  }
}
