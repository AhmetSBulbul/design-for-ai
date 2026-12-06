import { CanvasAction, CanvasActionBatchSchema, Project } from '@design-for-ai/shared';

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
  history?: ChatTurn[];
}): string {
  const recentHistory = (params.history ?? []).slice(-6);
  const historyText =
    recentHistory.length > 0
      ? recentHistory
          .map((m) => `${m.role === 'user' ? 'Kullanıcı' : 'Asistan'}: ${m.content}`)
          .join('\n')
      : '(İlk mesaj)';

  return `Sen "Design for AI" uygulamasının içinde çalışan bir UI Wireframe & Kullanıcı Akışı (User Flow) tasarım asistanısın.
ÖNEMLİ: Dosya sistemi veya shell araçlarını KULLANMA. Sadece metin ve yapısal JSON aksiyonları üret.

Kullanıcının istediği akışları, ekranları, basit UI bloklarını, yeniden kullanılabilir komponentleri, geçiş oklarını ve belirsiz noktaları (açık sorular) hızlıca planlamasına yardım ediyorsun.

Cevap formatın:
1. Önce kullanıcıya kısa, taranabilir, madde madde özet ver (Türkçe soruyorsa Türkçe).
2. Eğer canvas'ta değişiklik yapman gerekiyorsa (ekran, akış grubu, blok, ok, komponent veya not ekleme), cevabının EN SONUNA aşağıdaki formatta geçerli bir JSON kod bloğu ekle:

\`\`\`json:canvas-actions
{
  "actions": [
    ...
  ]
}
\`\`\`

Desteklenen action tipleri:
- { "type": "add_flow_group", "id": "grp-...", "title": "...", "description": "...", "color": "blue|emerald|amber|violet|rose|slate" }
- { "type": "add_component", "id": "cmp-...", "name": "ProductCard", "baseBlockType": "card", "description": "...", "propsHint": "title, price" }
- { "type": "add_screen", "screenId": "scr-...", "placementId": "pl-...", "name": "...", "platform": "mobile|web", "route": "/...", "description": "...", "groupId": "grp-...", "blocks": [{ "id": "blk-...", "type": "header|nav|sidebar|button|input|card|list|modal|text|image|badge|state|section", "label": "...", "description": "...", "componentId": "cmp-..." }] }
- { "type": "add_screen_instance", "placementId": "pl-...", "screenId": "scr-...", "groupId": "grp-...", "stateLabel": "Hata Durumu", "instanceNote": "..." }
- { "type": "add_block", "screenId": "scr-...", "blockId": "blk-...", "blockType": "button|input|...", "label": "...", "description": "..." }
- { "type": "connect_flow", "sourcePlacementId": "pl-...", "sourceBlockId": "blk-...", "targetPlacementId": "pl-...", "label": "Giriş başarılı", "style": "solid|dashed" }
- { "type": "add_note", "title": "...", "content": "...", "status": "open_question|note", "targetType": "screen|group|canvas", "targetId": "scr-...|grp-..." }
- { "type": "resolve_note", "noteId": "note-...", "resolution": "..." }

Kurallar:
- Akışları mantıklı Flow Group'lar içine sar.
- Aynı ekran başka bir akışta tekrar kullanılıyorsa \`add_screen_instance\` kullan.
- Koordinat (x, y) vermek zorunda değilsin; sistem otomatik düzenler.
- Belirsiz kalan tasarım kararlarını \`add_note\` ile \`status: "open_question"\` olarak ekle.
- Sadece soru soruluyorsa veya sohbet ediliyorsa json bloğu ekleme.

MEVCUT PROJE DURUMU:
${summarizeProjectForPrompt(params.project)}

SOHBET GEÇMİŞİ:
${historyText}

KULLANICININ YENİ MESAJI:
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
        displayMessage: displayMessage || 'Önerilen değişiklikler üretildi ancak şema doğrulamasından geçemedi.',
        actions: [],
        parseWarning: validated.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      };
    }
    return {
      displayMessage: displayMessage || 'Canvas değişiklikleri hazırlandı.',
      actions: validated.data.actions,
    };
  } catch (err: unknown) {
    return {
      displayMessage: displayMessage || fullText.trim(),
      actions: [],
      parseWarning: `JSON parse hatası: ${(err as Error).message}`,
    };
  }
}
