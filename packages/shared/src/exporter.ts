import { Project, ScreenPlacement } from './schema.js';

export function exportProjectToJson(project: Project): string {
  return JSON.stringify(project, null, 2);
}

export function exportProjectToMarkdown(project: Project): string {
  const lines: string[] = [];

  lines.push(`# ${project.name} — UI Wireframe & User Flow Spec`);
  lines.push('');
  lines.push(`- **Platform:** \`${project.platform}\``);
  lines.push(`- **Schema Version:** \`${project.schemaVersion}\``);
  lines.push(`- **Updated At:** ${project.updatedAt}`);
  if (project.description) {
    lines.push(`- **Description:** ${project.description}`);
  }
  lines.push('');

  // Reusable Components
  lines.push('## 1. Reusable Components');
  lines.push('');
  if (project.components.length === 0) {
    lines.push('_Henüz yeniden kullanılabilir komponent tanımlanmadı._');
  } else {
    for (const comp of project.components) {
      const usedInScreens = Object.values(project.screens)
        .filter((s) => s.blocks.some((b) => b.componentId === comp.id))
        .map((s) => `\`${s.name}\``);

      lines.push(`### \`${comp.name}\` (\`${comp.id}\`)`);
      lines.push(`- **Base Type:** \`${comp.baseBlockType}\``);
      if (comp.propsHint) lines.push(`- **Props / Data:** ${comp.propsHint}`);
      if (comp.description) lines.push(`- **Notes:** ${comp.description}`);
      lines.push(
        `- **Used In (${usedInScreens.length}):** ${usedInScreens.length > 0 ? usedInScreens.join(', ') : '_None yet_'}`,
      );
      lines.push('');
    }
  }

  // Helper for rendering a placement + its screen + outgoing edges
  const placementCountByScreen = new Map<string, number>();
  for (const p of project.placements) {
    placementCountByScreen.set(p.screenId, (placementCountByScreen.get(p.screenId) ?? 0) + 1);
  }

  const renderPlacement = (placement: ScreenPlacement) => {
    const screen = project.screens[placement.screenId];
    if (!screen) return;

    const repeatCount = placementCountByScreen.get(screen.id) ?? 1;
    const stateTag = placement.stateLabel ? ` — State: \`${placement.stateLabel}\`` : '';
    const repeatTag = repeatCount > 1 ? ` _(Shared screen · ${repeatCount} placements)_` : '';
    const routeTag = screen.route ? ` · \`${screen.route}\`` : '';

    lines.push(`#### ${screen.name} (\`${screen.platform}\`${routeTag})${stateTag}${repeatTag}`);
    lines.push(`- **Screen ID:** \`${screen.id}\` | **Placement ID:** \`${placement.id}\``);
    if (screen.description) lines.push(`- **Purpose:** ${screen.description}`);
    if (placement.instanceNote) lines.push(`- **Instance Note:** ${placement.instanceNote}`);

    if (screen.blocks.length > 0) {
      lines.push('- **UI Blocks (Top → Bottom):**');
      for (const blk of screen.blocks) {
        const comp = blk.componentId
          ? project.components.find((c) => c.id === blk.componentId)
          : null;
        const compTag = comp ? ` [Component: \`${comp.name}\`]` : '';
        const descTag = blk.description ? ` — ${blk.description}` : '';
        lines.push(`  - \`${blk.type}\` **${blk.label}**${compTag}${descTag}`);
      }
    }

    const outgoing = project.edges.filter((e) => e.sourcePlacementId === placement.id);
    if (outgoing.length > 0) {
      lines.push('- **Transitions (Outgoing Flows):**');
      for (const edge of outgoing) {
        const targetPl = project.placements.find((p) => p.id === edge.targetPlacementId);
        const targetScreen = targetPl ? project.screens[targetPl.screenId] : null;
        const sourceBlock = edge.sourceBlockId
          ? screen.blocks.find((b) => b.id === edge.sourceBlockId)
          : null;
        const trigger = sourceBlock ? `From \`${sourceBlock.label}\`` : 'From Screen';
        const edgeStyle = edge.style === 'dashed' ? ' _(alternative/error path)_' : '';
        const label = edge.label ? ` "${edge.label}"` : '';
        const cond = edge.condition ? ` [if: ${edge.condition}]` : '';
        const targetState = targetPl?.stateLabel ? ` (${targetPl.stateLabel})` : '';
        lines.push(
          `  - ${trigger}${label}${cond} → **${targetScreen?.name ?? edge.targetPlacementId}**${targetState}${edgeStyle}`,
        );
      }
    }

    const attachedNotes = project.notes.filter(
      (n) =>
        (n.targetType === 'screen' && n.targetId === screen.id) ||
        (n.targetType === 'placement' && n.targetId === placement.id),
    );
    if (attachedNotes.length > 0) {
      lines.push('- **Notes & Questions:**');
      for (const n of attachedNotes) {
        const badge =
          n.status === 'open_question'
            ? '[OPEN QUESTION]'
            : n.status === 'resolved'
              ? '[RESOLVED]'
              : '[NOTE]';
        lines.push(`  - ${badge} ${n.title ? `**${n.title}:** ` : ''}${n.content}`);
      }
    }

    lines.push('');
  };

  // Flow Groups
  lines.push('## 2. User Flows (Grouped)');
  lines.push('');
  for (const group of project.flowGroups) {
    lines.push(`### Flow Group: ${group.title} (\`${group.id}\`)`);
    if (group.description) {
      lines.push(`> ${group.description}`);
      lines.push('');
    }
    const groupNotes = project.notes.filter(
      (n) => n.targetType === 'group' && n.targetId === group.id,
    );
    for (const gn of groupNotes) {
      const badge = gn.status === 'open_question' ? '[OPEN QUESTION]' : '[NOTE]';
      lines.push(`- ${badge} ${gn.content}`);
    }
    if (groupNotes.length > 0) lines.push('');

    const members = project.placements.filter((p) => p.groupId === group.id);
    if (members.length === 0) {
      lines.push('_Bu akış grubunda henüz ekran yok._');
      lines.push('');
    } else {
      for (const pl of members) {
        renderPlacement(pl);
      }
    }
  }

  // Ungrouped Screens
  const ungrouped = project.placements.filter((p) => !p.groupId);
  if (ungrouped.length > 0) {
    lines.push('## 3. Standalone Screens (Ungrouped)');
    lines.push('');
    for (const pl of ungrouped) {
      renderPlacement(pl);
    }
  }

  // Open Questions Summary
  const openQuestions = project.notes.filter((n) => n.status === 'open_question');
  lines.push('## 4. Open Questions & Unresolved Decisions');
  lines.push('');
  if (openQuestions.length === 0) {
    lines.push('_Çözülmemiş açık soru yok._');
  } else {
    for (const q of openQuestions) {
      const targetInfo = q.targetId ? ` _(target: \`${q.targetType}:${q.targetId}\`)_` : '';
      lines.push(`- [ ] ${q.title ? `**${q.title}:** ` : ''}${q.content}${targetInfo}`);
    }
  }
  lines.push('');

  // Standalone Canvas Notes
  const canvasNotes = project.notes.filter(
    (n) => n.targetType === 'canvas' && n.status !== 'open_question',
  );
  if (canvasNotes.length > 0) {
    lines.push('## 5. General Notes');
    lines.push('');
    for (const n of canvasNotes) {
      lines.push(`- ${n.title ? `**${n.title}:** ` : ''}${n.content}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
