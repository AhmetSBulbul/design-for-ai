import { Project, Screen, ScreenPlacement } from './schema.js';

export const GROUP_HEADER_SAFE_TOP = 64;
export const GROUP_PADDING_X = 36;
export const GROUP_PADDING_BOTTOM = 44;
export const GROUP_PADDING_RIGHT = 44;

export function estimateScreenSize(
  screen: Screen,
  placement?: Pick<ScreenPlacement, 'stateLabel'>,
): { width: number; height: number } {
  const width = screen.platform === 'web' ? 320 : 248;

  let height = 42; // Top frame header
  if (screen.route || placement?.stateLabel) {
    height += 34;
  }

  height += 24; // Blocks container vertical padding
  if (screen.blocks.length === 0) {
    height += 60;
  } else {
    for (const block of screen.blocks) {
      height += (block.description ? 54 : 38) + 6;
    }
  }

  if (screen.description) {
    height += 54;
  }

  height += 16; // Safety buffer for font wrapping
  return { width, height };
}

export function computeGroupMinBounds(
  project: Project,
  groupId: string,
  measuredSizes?: Map<string, { width: number; height: number }>,
): { minWidth: number; minHeight: number } {
  let minWidth = 260;
  let minHeight = 220;

  for (const pl of project.placements) {
    if (pl.groupId !== groupId) continue;
    const screen = project.screens[pl.screenId];
    if (!screen) continue;

    const measured = measuredSizes?.get(`pl:${pl.id}`);
    const fallback = estimateScreenSize(screen, pl);
    const w = measured?.width && measured.width > 0 ? measured.width : fallback.width;
    const h = measured?.height && measured.height > 0 ? measured.height : fallback.height;

    const neededW = Math.max(GROUP_PADDING_X, pl.x) + w + GROUP_PADDING_RIGHT;
    const neededH = Math.max(GROUP_HEADER_SAFE_TOP, pl.y) + h + GROUP_PADDING_BOTTOM;

    if (neededW > minWidth) minWidth = neededW;
    if (neededH > minHeight) minHeight = neededH;
  }

  return {
    minWidth: Math.ceil(minWidth),
    minHeight: Math.ceil(minHeight),
  };
}

/**
 * Ensures every FlowGroup encloses all of its member screens with comfortable padding
 * and keeps child placements below the group's title bar.
 */
export function syncFlowGroupBounds(
  project: Project,
  measuredSizes?: Map<string, { width: number; height: number }>,
): void {
  for (const group of project.flowGroups) {
    for (const pl of project.placements) {
      if (pl.groupId !== group.id) continue;
      if (pl.x < 24) pl.x = 24;
      if (pl.y < GROUP_HEADER_SAFE_TOP) pl.y = GROUP_HEADER_SAFE_TOP;
    }

    const { minWidth, minHeight } = computeGroupMinBounds(project, group.id, measuredSizes);
    if (minWidth > group.width) group.width = minWidth;
    if (minHeight > group.height) group.height = minHeight;
  }
}
