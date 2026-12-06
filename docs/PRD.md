# Design for AI — Product Requirements Document (PRD)

**Versiyon:** v1.0 (MVP)  
**Mimari:** Local-First, Open-Source Web Uygulaması  
**Odak:** Web & Mobil Arayüz Wireframe + Kullanıcı Akışı (User Flow) Planlama

---

## 1. Problem & Vizyon

### Problem
Yapay zeka kodlama ajanlarıyla (Claude Code, Codex, Gemini/Antigravity) hızlı ürün geliştirirken:
- Kullanıcı akışlarını **toplu ve kuş bakışı** görmek zor.
- Arayüz yerleşimini, buton davranışlarını ve ekran geçişlerini **metinle anlatmak** belirsizlik yaratıyor.
- Brainstorm sırasında netleşmeyen noktalar (açık sorular) dağınık notlarda kayboluyor.

### Vizyon
**Design for AI**, yazılım mühendislerinin kod yazmaya başlamadan önce web ve mobil arayüzlerini **hızlıca wireframe + akış diyagramı** olarak planlayabildiği, **lokal AI Companion** ile konuşarak çizimi hızlandırabildiği ve çıktısını **kodlama ajanlarının kusursuz anlayacağı formatta** üreten açık kaynak bir lokal araçtır.

---

## 2. Hedef Kullanıcı & Temel Akış

1. **Proje Oluştur:** Merkezi klasörde yeni bir proje başlat (Web, Mobil veya Hibrit).
2. **Brainstorm & AI ile Taslak Çıkar:** Sağ paneldeki AI Companion ile konuş; temel akış gruplarını, ekranları ve belirsiz soruları canvas'a otomatik eklet.
3. **Görsel Düzenle (Tek Sonsuz Canvas):**
   - Akışları **Akış Grupları (Flow Groups)** içine sar ve başlıklandır (*örn. Onboarding, Checkout*).
   - Ekranların içine basit **UI Blokları** yerleştir.
   - Tekrar eden parçaları **Reusable Component** olarak işaretle.
   - Ekranlardan veya doğrudan butonlardan diğer ekranlara **akış okları** çek.
   - Net olmayan yerlere **Not / Açık Soru** bırak.
4. **Dışa Aktar & Ajanla Kullan:** Yapısal **Markdown + JSON** çıktısını (ve eşlikçi `SKILL.md` dosyasını) kodlama ajanına ver, geliştirmeye net bir spekle başla.

---

## 3. v1.0 Özellik Kapsamı (Scope)

### 3.1. Proje Yönetimi & Dosya Yapısı
- **v1 Yaklaşımı (Bağımsız Merkezi Klasör):** Kullanım kolaylığı için tüm projeler uygulamanın kendi veri klasörü altında (`./data/projects/<project-slug>/`) yönetilir.
- **v2 Hazırlığı (Taşınabilir Yapı):** Her proje kendi klasöründe **tamamen bağımsız (self-contained)** yaşar (`project.json`, `exports/flow.md`, `exports/flow.json`). İleride tek hamlede herhangi bir kod reposunun içine (`.design-for-ai/`) taşınabilir ve merkezi bir `registry.json` ile listelenebilir.

### 3.2. Tek Sonsuz Canvas & Akış Grupları
- **Zoom-out / Zoom-in Deneyimi:** Uzaklaşınca tüm kullanıcı akışı, yakınlaşınca ekran içi wireframe detayı net görünür.
- **Akış Grupları (Flow Groups / Sections):**
  - İlgili ekranları çevreleyen, başlıklı ve renk kodlu çerçeveler (*örn. "Auth Akışı", "Ödeme Akışı"*).
  - Grup taşındığında içindeki ekranlar birlikte hareket eder.
- **Ekranlar (Web & Mobil Çerçeveleri) ve Ekran Tekrarı:**
  - `Mobile (390px oranlı)` ve `Web (1280px oranlı)` hazır çerçeve tipleri.
  - **Ekran Tekrarı (Instance / Referans):** Aynı ekran (ör. `Login` veya `Ana Sayfa`) birden fazla akış grubunda **bağlı referans (instance)** olarak tekrar kullanılabilir. İstenirse her yerleşime durum etiketi (*"Hata Durumu"*, *"Boş Liste"*) eklenebilir veya "Bağımsız Kopyala (Detach)" ile ayrıştırılabilir.
- **Akış Okları (Flow Edges):**
  - Hem **ekrandan ekrana** hem de doğrudan belirli bir **UI bloğundan (ör. "Satın Al" butonu) hedef ekrana** bağlanabilir.
  - Ok üzerinde aksiyon / koşul etiketi (*örn. `Tıkla: Giriş Yap [Başarılı]`*).
  - Çizgi stili ayrımı: Normal akış (düz), alternatif/hata akışı (kesikli).

### 3.3. Basit UI Blokları (Wireframe Primitives)
Hızlı akış planlaması için sade, temiz blok seti:
- **Yapısal:** `Header / AppBar`, `Sidebar / Drawer`, `Bottom Tab / Nav`, `Modal / Sheet`, `Section / Container`
- **İçerik & Aksiyon:** `Button`, `Input / Form Field`, `Card`, `List / Table`, `Text / Heading`, `Image / Media`, `Badge / Tag`, `Empty / Loading State`
- Her blokta: Başlık/etiket, kısa açıklama (AI notu), opsiyonel komponent bağı.

### 3.4. Yeniden Kullanılabilir Komponentler (Reusable Components)
- Kullanıcı herhangi bir bloğu veya blok grubunu **"Komponent Olarak Kaydet"** diyebilir (*örn. `ProductCard`, `PrimaryNavbar`, `AuthForm`*).
- Sol paneldeki **Komponent Kütüphanesi**'nden sürükleyip başka ekranlara bırakılabilir.
- Her komponentin üzerinde **kaç ekranda kullanıldığı** görünür; tıklandığında ilgili ekranlar canvas'ta vurgulanır.
- Export çıktısında komponentler ayrı bir bölümde tanımlanır ve ekranlar bu komponentlere ID/isim ile referans verir (AI kodlarken tekrarlı komponent üretmez).

### 3.5. Notlar & Açık Sorular (Notes & Open Questions)
- Notlar 3 yere bağlanabilir: **Akış Grubu**, **Ekran**, **UI Bloğu** (ayrıca serbest **Sticky Note**).
- Durum etiketi:
  - `Not (Info)` — AI'ya net talimat (*"Bu liste infinite scroll olacak"*).
  - `Açık Soru (Open Question)` — Brainstorm'da henüz karara bağlanmamış belirsizlik (*"Misafir kullanıcı sepete ekleyebilecek mi?"*).
  - `Çözüldü (Resolved)` — Karar verilmiş madde.
- Sol panelde **"Açık Sorular"** sekmesi tüm belirsizlikleri listeler; tıklayınca canvas ilgili ekrana/nota odaklanır.

### 3.6. AI Companion (Lokal CLI Entegrasyonu)
- **Çalışma Prensibi:** Token çekme veya harici API zorunluluğu yok. Lokal Node.js backend, kullanıcının makinesinde kurulu resmi CLI araçlarını `child_process` ile çalıştırır ve çıktıyı SSE ile canlı akıtır.
- **v1 Sağlayıcıları:**
  - **Claude Code (`claude`)**
  - **Gemini CLI (`gemini`)**
  - *(Adapter mimarisiyle **Codex CLI (`codex`)** ve diğerleri v1.5'te tek dosya ekleyerek bağlanabilecek şekilde tasarlanır.)*
- **Canvas Manipülasyonu:**
  - Sohbette verilen komutlarla (*"Bir e-ticaret için onboarding + ürün detay + sepet akışı kur, ödeme yöntemi belirsiz olsun"*):
    - Akış grubu, ekran, UI bloğu, ok, komponent ve açık soru oluşturabilir/güncelleyebilir.
  - Değişiklikler yapısal **Canvas Patch / Operations JSON** olarak döner, doğrulanır ve **Undo/Redo geçmişine** eklenerek uygulanır (beğenmezsen tek `Cmd+Z` ile geri al).
  - Çalıştırmadan önce makinede hangi CLI'lerin hazır olduğunu otomatik algılar ve üstte seçim kutusu sunar.

### 3.7. Export & AI Skill
- **JSON Export (`flow.json`):** Tüm veri modelinin temiz, şemalı çıktısı.
- **AI-Optimized Markdown Export (`flow.md`):** Kodlama ajanlarının minimum tokenla maksimum bağlam alacağı hiyerarşik spek:
  - Proje özeti & platformlar
  - Reusable Component kataloğu (kullanım yerleriyle)
  - Akış Gruplarına göre ekranlar, içindeki UI blokları ve geçiş kuralları (edge'ler)
  - Çözülmemiş **Açık Sorular** listesi
- **Companion Skill (`SKILL.md`):** Başka bir projedeki AI ajanına `flow.md` + `flow.json` dosyalarını nasıl okuyup UI geliştirmesi gerektiğini öğreten hazır skill şablonu.

---

## 4. Arayüz Yerleşimi & Görsel Dil

### Görsel Stil
- **Excalidraw ferahlığı:** Sade, düşük gürültülü, gözü yormayan arayüz; bol boşluk, yumuşak sınırlar, açık/koyu tema desteği.
- **Teknik akış netliği:** Ekran kartları, grup çerçeveleri ve yön okları okunabilir, hizalı ve net (ADHD dostu yüksek taranabilirlik).

### Ekran Yerleşimi
- **Üst Bar (Compact Toolbar):** Proje seçici/yeni proje, Hızlı ekle (`+ Akış Grubu`, `+ Mobil Ekran`, `+ Web Ekran`, `+ Sticky Note`), Undo/Redo, Export (`MD / JSON`), Tema.
- **Sol Panel (Açılır/Kapanır — 3 Sekme):**
  1. `Bloklar` (sürükle-bırak UI primitives)
  2. `Komponentler` (reusable kütüphane + kullanım sayısı)
  3. `Açık Sorular` (belirsiz maddeler listesi + tek tıkla odaklan)
- **Orta Alan:** Sonsuz Canvas (React Flow) + alt ortada Excalidraw tarzı minimal araç çubuğu (Seç, Pan, Grup, Ekran, Not, Fit View).
- **Sağ Panel (Açılır/Kapanır — 2 Sekme):**
  1. `Inspector` (seçili grup/ekran/blok/ok özellikleri + AI Notu)
  2. `AI Companion` (Claude/Gemini seçici + sohbet + canvas'a uygulanan aksiyon özeti)

---

## 5. Veri Modeli Özeti (`project.json`)

```ts
interface Project {
  schemaVersion: "1.0";
  id: string;
  name: string;
  description: string;
  platform: "web" | "mobile" | "both";
  createdAt: string;
  updatedAt: string;

  flowGroups: FlowGroup[];          // Başlıklı akış çerçeveleri
  screens: Record<string, Screen>;  // Kanonik ekran tanımları (wireframe blokları burada)
  placements: ScreenPlacement[];    // Canvas üzerindeki ekran yerleşimleri (tekrar destekli)
  edges: FlowEdge[];                // Ekran/Blok -> Ekran geçiş okları
  components: ComponentDef[];       // Reusable komponent tanımları
  notes: NoteItem[];                // Notlar & Açık Sorular (bağlı veya serbest)
}
```

- **Neden `screens` + `placements` ayrı?**
  Aynı ekran (`screenId`) birden fazla `FlowGroup` içinde farklı `placements` olarak yer alabilir. Böylece hem görsel akış kopmaz hem de AI çıktısında aynı ekranın tekrar eden yerleri netleşir.

---

## 6. Kapsam Dışı (v1) & Gelecek Yol Haritası

### v1.5 (Hemen Arkası)
- **Codex CLI (`codex`)** adaptörü.
- **Code-to-Flow:** Mevcut bir proje klasörünü/reposunu okuyup ekranları ve kullanıcı akışını otomatik canvas'a çıkarma.
- **Balsamiq esintili** zengin wireframe blokları ve stil seçenekleri.

### v2.0+
- **Repo İçi Çalışma + Merkezi Registry:** Projeleri direkt ilgili repo içindeki `.design-for-ai/` klasöründe tutma + `~/.design-for-ai/registry.json` ile toplu listeleme.
- **MCP Server:** Coding agent'ların canlı canvas state'ini doğrudan MCP üzerinden okuyup güncellemesi.
- **Yeni Diyagram Modları:** Sistem mimarisi, AI agent iş akışları (workflow) planlama.

---

## 7. Teknik Mimari & Stack

| Katman | Teknoloji |
|---|---|
| **Monorepo / Paketleme** | TypeScript + npm workspaces (`apps/web`, `apps/server`, `packages/shared`) |
| **Frontend** | Vite + React + TypeScript + Tailwind CSS + Lucide Icons |
| **Canvas Motoru** | React Flow (`@xyflow/react`) |
| **State & History** | Zustand (+ Undo/Redo geçmişi) |
| **Lokal Backend** | Node.js + Hono (`child_process` CLI runner + SSE streaming + dosya sistemi) |
| **Validasyon** | Zod (hem `project.json` hem AI Companion operasyonları için ortak şema) |
| **Lokal AI CLI'ler** | `claude` (Claude Code), `gemini` (Gemini CLI) — Adapter pattern |
