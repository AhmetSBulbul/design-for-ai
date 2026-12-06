# Design for AI — Geliştirme Planı (Implementation Plan)

Bu plan, `docs/PRD.md` kapsamındaki v1.0 sürümünü küçük, test edilebilir ve çalışan fazlar halinde geliştirmek için hazırlanmıştır.

---

## 1. Proje Klasör Yapısı

```text
design-for-ai/
├── docs/
│   ├── PRD.md
│   └── IMPLEMENTATION_PLAN.md
├── packages/
│   └── shared/                 # Ortak TypeScript tipleri, Zod şemaları, AI ops & Markdown/JSON exporter
├── apps/
│   ├── server/                 # Lokal Node.js (Hono) sunucu: Proje CRUD, Export, CLI Adapter & SSE
│   └── web/                    # Vite + React + Tailwind + React Flow canvas uygulaması
├── skills/
│   └── design-for-ai/
│       └── SKILL.md            # Harici kodlama ajanları için akış okuma/uygulama skill şablonu
├── data/                       # Lokal projelerin tutulduğu klasör (gitignored, v1 merkezi depo)
│   └── projects/
└── package.json                # Tek komutla (`npm run dev`) web + server başlatma
```

---

## 2. Geliştirme Fazları

### Faz 1: Temel İskelet & Ortak Şema
- Monorepo kurulumu (`packages/shared`, `apps/server`, `apps/web`).
- `packages/shared` içinde Zod şemaları (`Project`, `FlowGroup`, `Screen`, `ScreenPlacement`, `UIBlock`, `FlowEdge`, `ComponentDef`, `NoteItem`) ve AI operasyon şemaları (`CanvasAction`).
- `apps/server` temel Hono kurulumu:
  - Proje listeleme, oluşturma, okuma, kaydetme, silme (`./data/projects/<slug>/project.json`).
  - Sağlık kontrolü + kurulu CLI tespiti (`claude`, `gemini` binary check).
- Tek komutla geliştirme ortamı (`npm run dev` → backend + frontend eşzamanlı).

**Çıktı:** Çalışan boş uygulama iskeleti, proje oluşturma & diskte JSON kaydetme.

---

### Faz 2: Sonsuz Canvas, Akış Grupları & Ekranlar
- React Flow (`@xyflow/react`) + Zustand store + **Undo/Redo** altyapısı + Auto-save.
- Özel Canvas Node tipleri:
  - **FlowGroupNode:** Yeniden boyutlandırılabilir, başlıklı ve renkli akış çerçevesi.
  - **ScreenNode:** Web & Mobil wireframe çerçevesi; içinde sıralanabilir UI blokları ve durum etiketi.
  - **StickyNoteNode:** Serbest not / açık soru kartı.
- **Ekran Tekrarı (Instance):** Sağ tık veya Inspector'dan *"Başka Akışta Tekrarla (Linked Instance)"* ve *"Bağımsız Kopyala (Detach)"*.
- **Akış Okları (FlowEdge):**
  - Ekran-ekran ve blok(buton)-ekran bağlantıları.
  - Ok üstünde tıklanabilir etiket + düz/kesikli (mutlu/hata yolu) stili.
- Excalidraw esintili temiz arayüz: Üst bar, alt minimal araç çubuğu, açılır/kapanır sol & sağ paneller, Açık/Koyu tema.

**Çıktı:** Elle eksiksiz akış grubu, ekran, ok ve not çizebilen, kaydeden ve geri alabilen canvas.

---

### Faz 3: UI Blokları, Komponent Kütüphanesi & Açık Sorular
- Sol Panel — **Bloklar:** Sürükle-bırak veya tek tıkla seçili ekrana basit UI blokları ekleme, ekran içi sıralama/düzenleme/silme.
- Sol Panel — **Komponentler:**
  - Bir bloğu "Reusable Component" yapma.
  - Kütüphaneden başka ekranlara ekleme.
  - Kullanım sayacı + tıklayınca ilgili ekranları canvas'ta vurgulama.
- Sol Panel — **Açık Sorular & Notlar:**
  - Tüm `Open Question` ve notların merkezi listesi.
  - Durum değiştirme (`Open` → `Resolved`) + tıklayınca canvas kamerasını ilgili yere kaydırma (`fitView` / `setCenter`).
- Sağ Panel — **Inspector:** Seçili öğenin (Grup, Ekran, Blok, Ok, Not) tüm özelliklerini ve AI açıklamasını düzenleme.

**Çıktı:** Wireframe + reusable component + brainstorm not takibi tam çalışır durumda.

---

### Faz 4: AI Companion (Claude Code & Gemini CLI)
- `apps/server` içinde **Provider Adapter** mimarisi:
  - `CliProvider` ortak arayüzü (`checkAvailability`, `runPromptStream`).
  - `ClaudeCodeProvider`: `claude` CLI headless + stream-json.
  - `GeminiCliProvider`: `gemini` CLI headless + stream-json.
  - *(Gelecek `CodexProvider` için hazır tip/kayıt yapısı.)*
- Prompt mühendisliği & sistem bağlamı:
  - Mevcut proje özeti + `CanvasAction` JSON şeması modele gönderilir.
  - Model doğal dilde yanıt verir + uygulanacak canvas aksiyonlarını yapısal JSON bloğu olarak üretir.
- `apps/web` Sağ Panel — **AI Companion:**
  - Sağlayıcı seçici (`Claude` / `Gemini`), kurulu durum göstergesi.
  - Canlı streaming sohbet arayüzü.
  - Gelen `CanvasAction` listesini Zod ile doğrulayıp canvas'a otomatik (veya tek tıkla) uygulama + Undo desteği + ne eklendiğinin kısa özeti.

**Çıktı:** Sohbetten *"E-ticaret sepet akışı ekle, ödeme adımını açık soru bırak"* dediğinde canvas'ın canlı olarak çizilmesi.

---

### Faz 5: Export (Markdown / JSON) & Companion Skill
- `packages/shared` içinde deterministic **Markdown + JSON Exporter**:
  - AI ajanlarının en verimli okuyacağı hiyerarşik `flow.md` üretimi.
  - İndirme + panoya tek tıkla kopyalama + proje klasörüne (`exports/flow.md`, `exports/flow.json`) otomatik yazma.
- `skills/design-for-ai/SKILL.md`:
  - Başka bir kod projesinde Claude Code / Gemini / Antigravity'ye bu çıktıları nasıl okuyup ekran ve akışları hatasız kodlayacağını öğreten skill dosyası.
- Son doğrulama: Hayali bir mobil + web projesiyle uçtan uca akış testi (Brainstorm → AI ile oluşturma → Elle düzenleme → Export).

**Çıktı:** Kullanıma hazır v1.0 + diğer projelerde kullanılacak AI Skill.

---

## 3. Doğrulama Kriterleri (v1.0 Done Tanımı)

- [ ] `npm run dev` ile tek komutta hem backend hem frontend açılıyor.
- [ ] Akış grupları, Web/Mobil ekranlar, tekrarlanan ekran referansları ve buton bazlı oklar akıcı çalışıyor.
- [ ] Reusable component tanımlanabiliyor ve kullanıldığı ekranlar takip edilebiliyor.
- [ ] Açık sorular listeleniyor ve tek tıkla canvas'ta ilgili ekrana gidiliyor.
- [ ] Claude Code ve Gemini CLI üzerinden sohbetle canvas'a grup/ekran/blok/ok/not eklenebiliyor ve `Cmd+Z` ile geri alınabiliyor.
- [ ] Tek tıkla temiz `flow.md` + `flow.json` export alınıyor ve `SKILL.md` hazır.
