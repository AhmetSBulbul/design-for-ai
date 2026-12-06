import { Platform, Project } from './schema.js';

export function slugify(input: string): string {
  const trMap: Record<string, string> = {
    ç: 'c',
    ğ: 'g',
    ı: 'i',
    ö: 'o',
    ş: 's',
    ü: 'u',
    Ç: 'c',
    Ğ: 'g',
    İ: 'i',
    Ö: 'o',
    Ş: 's',
    Ü: 'u',
  };
  const replaced = input.replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => trMap[c] ?? c);
  return (
    replaced
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project'
  );
}

export function createEmptyProject(params: {
  name: string;
  description?: string;
  platform?: Platform;
  slug?: string;
}): Project {
  const now = new Date().toISOString();
  const slug = params.slug || slugify(params.name);
  return {
    schemaVersion: '1.0',
    id: `proj-${Math.random().toString(36).slice(2, 8)}`,
    slug,
    name: params.name,
    description: params.description ?? '',
    platform: params.platform ?? 'both',
    createdAt: now,
    updatedAt: now,
    flowGroups: [],
    screens: {},
    placements: [],
    edges: [],
    components: [],
    notes: [],
  };
}

export function createStarterProject(params: {
  name: string;
  description?: string;
  platform?: Platform;
  slug?: string;
}): Project {
  const now = new Date().toISOString();
  const slug = params.slug || slugify(params.name);
  const screenPlatform = params.platform === 'web' ? 'web' : 'mobile';

  return {
    schemaVersion: '1.0',
    id: `proj-${Math.random().toString(36).slice(2, 8)}`,
    slug,
    name: params.name,
    description: params.description ?? 'Örnek başlangıç akışı — serbestçe düzenleyebilirsin.',
    platform: params.platform ?? 'mobile',
    createdAt: now,
    updatedAt: now,
    components: [
      {
        id: 'cmp-primary-btn',
        name: 'PrimaryButton',
        description: 'Ana aksiyon butonu (loading ve disabled destekli)',
        baseBlockType: 'button',
        propsHint: 'label, onPress, loading',
        color: 'violet',
      },
      {
        id: 'cmp-app-header',
        name: 'AppHeader',
        description: 'Geri butonu ve sayfa başlığı içeren üst bar',
        baseBlockType: 'header',
        propsHint: 'title, showBack, rightAction',
        color: 'blue',
      },
    ],
    flowGroups: [
      {
        id: 'grp-onboarding',
        title: 'Onboarding & Giriş Akışı',
        description: 'Yeni ve mevcut kullanıcıların uygulamaya giriş adımları',
        color: 'blue',
        x: 60,
        y: 60,
        width: 980,
        height: 490,
      },
    ],
    screens: {
      'scr-welcome': {
        id: 'scr-welcome',
        name: 'Hoş Geldin',
        platform: screenPlatform,
        route: '/welcome',
        description: 'Değer önerisi ve giriş/kayıt seçimi',
        blocks: [
          { id: 'blk-w1', type: 'image', label: 'Hero İllüstrasyon' },
          { id: 'blk-w2', type: 'text', label: 'Başlık & Kısa Değer Önerisi' },
          {
            id: 'blk-w3',
            type: 'button',
            label: 'Giriş Yap',
            componentId: 'cmp-primary-btn',
          },
          { id: 'blk-w4', type: 'button', label: 'Misafir Devam Et', variant: 'secondary' },
        ],
      },
      'scr-login': {
        id: 'scr-login',
        name: 'Giriş Ekranı',
        platform: screenPlatform,
        route: '/login',
        description: 'E-posta/şifre veya sosyal giriş',
        blocks: [
          { id: 'blk-l1', type: 'header', label: 'Giriş Yap', componentId: 'cmp-app-header' },
          { id: 'blk-l2', type: 'input', label: 'E-posta Adresi' },
          { id: 'blk-l3', type: 'input', label: 'Şifre' },
          {
            id: 'blk-l4',
            type: 'button',
            label: 'Devam Et',
            componentId: 'cmp-primary-btn',
          },
        ],
      },
      'scr-home': {
        id: 'scr-home',
        name: 'Ana Sayfa',
        platform: screenPlatform,
        route: '/home',
        description: 'Kullanıcının ana kontrol ekranı',
        blocks: [
          { id: 'blk-h1', type: 'header', label: 'Ana Sayfa', componentId: 'cmp-app-header' },
          { id: 'blk-h2', type: 'card', label: 'Özet Kartı' },
          { id: 'blk-h3', type: 'list', label: 'Son Aktiviteler' },
          { id: 'blk-h4', type: 'nav', label: 'Alt Tab Bar (Ana / Keşfet / Profil)' },
        ],
      },
    },
    placements: [
      {
        id: 'pl-welcome',
        screenId: 'scr-welcome',
        groupId: 'grp-onboarding',
        x: 40,
        y: 80,
      },
      {
        id: 'pl-login',
        screenId: 'scr-login',
        groupId: 'grp-onboarding',
        x: 360,
        y: 80,
      },
      {
        id: 'pl-home',
        screenId: 'scr-home',
        groupId: 'grp-onboarding',
        x: 680,
        y: 80,
      },
    ],
    edges: [
      {
        id: 'edge-1',
        sourcePlacementId: 'pl-welcome',
        sourceBlockId: 'blk-w3',
        targetPlacementId: 'pl-login',
        label: 'Giriş seçildi',
        style: 'solid',
      },
      {
        id: 'edge-2',
        sourcePlacementId: 'pl-login',
        sourceBlockId: 'blk-l4',
        targetPlacementId: 'pl-home',
        label: 'Giriş başarılı',
        style: 'solid',
      },
      {
        id: 'edge-3',
        sourcePlacementId: 'pl-welcome',
        sourceBlockId: 'blk-w4',
        targetPlacementId: 'pl-home',
        label: 'Misafir modu',
        style: 'dashed',
      },
    ],
    notes: [
      {
        id: 'note-q1',
        title: 'Sosyal Giriş Gerekli mi?',
        content: 'Google / Apple ile giriş v1 içinde olacak mı yoksa sadece e-posta yeterli mi?',
        status: 'open_question',
        targetType: 'screen',
        targetId: 'scr-login',
        createdAt: now,
      },
    ],
  };
}
