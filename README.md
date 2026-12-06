# Design for AI

Web ve mobil arayüzler için **local-first, AI-dostu wireframe ve kullanıcı akışı (user flow)** planlama aracı.

## Özellikler (v1.0)
- **Tek Sonsuz Canvas + Akış Grupları:** Akışları başlıklı çerçevelere sar, uzaklaşınca tüm akışı, yakınlaşınca ekran içi UI bloklarını gör.
- **Ekran Tekrarı (Linked Instances):** Aynı ekranı birden fazla akışta bağlı referans olarak kullan veya bağımsız kopyaya ayır.
- **Basit UI Blokları & Reusable Components:** Blokları ekrana sürükle-bırak, ortak parçaları komponent yap ve hangi ekranlarda kullanıldığını tek tıkla vurgula.
- **Notlar & Açık Sorular:** Brainstorm sırasında belirsiz kalan kararları işaretle, sol panelden tek tıkla ilgili ekrana odaklan.
- **Lokal AI Companion:** Kurulu **Antigravity CLI (`agy`)** veya **Claude Code (`claude`)** üzerinden konuşarak canvas'a akış, ekran, blok, ok ve açık soru ekle (Undo destekli).
- **AI-Ready Export + Skill:** Otomatik `flow.md` & `flow.json` çıktısı + kodlama ajanları için hazır `skills/design-for-ai/SKILL.md`.

## Kurulum & Çalıştırma

```bash
npm install
npm run dev
```

- **Web Arayüzü:** http://localhost:5173
- **Lokal Sunucu:** http://localhost:3001
- **Proje Dosyaları (v1):** `./data/projects/<proje-adi>/`

## Dokümanlar
- `docs/PRD.md` — Ürün gereksinimleri ve yol haritası
- `docs/IMPLEMENTATION_PLAN.md` — Geliştirme planı
- `skills/design-for-ai/SKILL.md` — Kodlama ajanları için skill şablonu
