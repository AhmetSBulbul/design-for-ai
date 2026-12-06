import { Locale, Platform, Project } from './schema.js';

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
  locale?: Locale;
}): Project {
  const now = new Date().toISOString();
  const slug = params.slug || slugify(params.name);
  const screenPlatform = params.platform === 'web' ? 'web' : 'mobile';
  const isTr = params.locale === 'tr';

  return {
    schemaVersion: '1.0',
    id: `proj-${Math.random().toString(36).slice(2, 8)}`,
    slug,
    name: params.name,
    description:
      params.description ??
      (isTr
        ? 'Örnek başlangıç akışı — serbestçe düzenleyebilirsin.'
        : 'Starter sample flow — feel free to edit or expand with AI.'),
    platform: params.platform ?? 'mobile',
    createdAt: now,
    updatedAt: now,
    components: [
      {
        id: 'cmp-primary-btn',
        name: 'PrimaryButton',
        description: isTr
          ? 'Ana aksiyon butonu (loading ve disabled destekli)'
          : 'Primary CTA button with loading and disabled states',
        baseBlockType: 'button',
        propsHint: 'label, onPress, loading',
        color: 'violet',
      },
      {
        id: 'cmp-app-header',
        name: 'AppHeader',
        description: isTr
          ? 'Geri butonu ve sayfa başlığı içeren üst bar'
          : 'Top navigation bar with back button and page title',
        baseBlockType: 'header',
        propsHint: 'title, showBack, rightAction',
        color: 'blue',
      },
    ],
    flowGroups: [
      {
        id: 'grp-onboarding',
        title: isTr ? 'Onboarding & Giriş Akışı' : 'Onboarding & Auth Flow',
        description: isTr
          ? 'Yeni ve mevcut kullanıcıların uygulamaya giriş adımları'
          : 'Entry journey for new and returning users',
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
        name: isTr ? 'Hoş Geldin' : 'Welcome',
        platform: screenPlatform,
        route: '/welcome',
        description: isTr
          ? 'Değer önerisi ve giriş/kayıt seçimi'
          : 'Value proposition and sign-in / guest entry options',
        blocks: [
          {
            id: 'blk-w1',
            type: 'image',
            label: isTr ? 'Hero İllüstrasyon' : 'Hero Illustration',
          },
          {
            id: 'blk-w2',
            type: 'text',
            label: isTr ? 'Başlık & Kısa Değer Önerisi' : 'Headline & Value Prop',
          },
          {
            id: 'blk-w3',
            type: 'button',
            label: isTr ? 'Giriş Yap' : 'Sign In',
            componentId: 'cmp-primary-btn',
          },
          {
            id: 'blk-w4',
            type: 'button',
            label: isTr ? 'Misafir Devam Et' : 'Continue as Guest',
            variant: 'secondary',
          },
        ],
      },
      'scr-login': {
        id: 'scr-login',
        name: isTr ? 'Giriş Ekranı' : 'Sign In',
        platform: screenPlatform,
        route: '/login',
        description: isTr ? 'E-posta/şifre veya sosyal giriş' : 'Email/password or social login',
        blocks: [
          {
            id: 'blk-l1',
            type: 'header',
            label: isTr ? 'Giriş Yap' : 'Sign In',
            componentId: 'cmp-app-header',
          },
          { id: 'blk-l2', type: 'input', label: isTr ? 'E-posta Adresi' : 'Email Address' },
          { id: 'blk-l3', type: 'input', label: isTr ? 'Şifre' : 'Password' },
          {
            id: 'blk-l4',
            type: 'button',
            label: isTr ? 'Devam Et' : 'Continue',
            componentId: 'cmp-primary-btn',
          },
        ],
      },
      'scr-home': {
        id: 'scr-home',
        name: isTr ? 'Ana Sayfa' : 'Home',
        platform: screenPlatform,
        route: '/home',
        description: isTr ? 'Kullanıcının ana kontrol ekranı' : 'Primary user dashboard screen',
        blocks: [
          {
            id: 'blk-h1',
            type: 'header',
            label: isTr ? 'Ana Sayfa' : 'Home',
            componentId: 'cmp-app-header',
          },
          { id: 'blk-h2', type: 'card', label: isTr ? 'Özet Kartı' : 'Summary Card' },
          { id: 'blk-h3', type: 'list', label: isTr ? 'Son Aktiviteler' : 'Recent Activity' },
          {
            id: 'blk-h4',
            type: 'nav',
            label: isTr ? 'Alt Tab Bar (Ana / Keşfet / Profil)' : 'Bottom Tabs (Home / Explore / Profile)',
          },
        ],
      },
    },
    placements: [
      { id: 'pl-welcome', screenId: 'scr-welcome', groupId: 'grp-onboarding', x: 40, y: 80 },
      { id: 'pl-login', screenId: 'scr-login', groupId: 'grp-onboarding', x: 360, y: 80 },
      { id: 'pl-home', screenId: 'scr-home', groupId: 'grp-onboarding', x: 680, y: 80 },
    ],
    edges: [
      {
        id: 'edge-1',
        sourcePlacementId: 'pl-welcome',
        sourceBlockId: 'blk-w3',
        targetPlacementId: 'pl-login',
        label: isTr ? 'Giriş seçildi' : 'Sign in clicked',
        style: 'solid',
      },
      {
        id: 'edge-2',
        sourcePlacementId: 'pl-login',
        sourceBlockId: 'blk-l4',
        targetPlacementId: 'pl-home',
        label: isTr ? 'Giriş başarılı' : 'Auth success',
        style: 'solid',
      },
      {
        id: 'edge-3',
        sourcePlacementId: 'pl-welcome',
        sourceBlockId: 'blk-w4',
        targetPlacementId: 'pl-home',
        label: isTr ? 'Misafir modu' : 'Guest mode',
        style: 'dashed',
      },
    ],
    notes: [
      {
        id: 'note-q1',
        title: isTr ? 'Sosyal Giriş Gerekli mi?' : 'Social Login Needed?',
        content: isTr
          ? 'Google / Apple ile giriş v1 içinde olacak mı yoksa sadece e-posta yeterli mi?'
          : 'Should Google / Apple sign-in be included in v1, or is email/password enough?',
        status: 'open_question',
        targetType: 'screen',
        targetId: 'scr-login',
        createdAt: now,
      },
    ],
  };
}
