# HG 722 yedek noktasi — 2026-12-05

Bu dal, 2026-12-05 tarihinde calisma oncesi kaynak kodu referansi olarak olusturuldu.

- Repository: 722heas/722HLS
- Kaynak dal: main
- Kaynak commit: c46656257ed93c31a02c9f924eaf7cd1db4f76e7
- Yedek dal: backup/2026-12-05-before-work
- Supabase project ref: iolwuuvevuzvjzgerhwr
- Supabase region: eu-central-1
- Supabase database engine: PostgreSQL 17

## Supabase envanteri

Aktif Edge Functions:
- content-sync (v6, JWT required)
- content-public (v6, JWT not required)
- maintenance-control (v1, JWT not required; function body performs admin authorization for writes)
- visitor-analytics (v1, JWT not required; function body performs admin authorization for stats)

Public tablolar:
- question_reports — 6 kayit
- visitor_sessions — 156 kayit
- visitor_daily_uniques — 78 kayit
- maintenance_control — 1 kayit

Storage envanteri:
- storage.buckets tablosunda bucket yok; Storage dosya yedegi gerektiren bucket tespit edilmedi.

Migration history:
- 20261203030106_create_question_reports
- 20261204120514_add_anonymous_visitor_analytics
- 20261205013345_add_maintenance_mode_control

Bakim modu mevcut degeri: enabled=false.

## Yedek kapsam siniri — ONEMLI

Bu Git dalindaki yedek yalnizca Git repository kaynak kodunu ve bu envanter kaydini sabitler. Supabase veritabani satirlarinin tam SQL/CSV disari aktarimi, Auth kullanici kayitlari, proje secrets/environment variables, Supabase platform ayarlari ve Storage binary dosyalari bu dalda yedeklenmis degildir.

Bu bilgiler hassas oldugu icin public repository'ye eklenmemistir. Tam felaket kurtarma yedegi icin Supabase Dashboard/CLI uzerinden ayri ve erisimi kisitli bir veritabani yedegi alinmali; secrets de guvenli parola kasasinda ayrica saklanmalidir.

Not: Soru havuzu ve ders notlarinin asil icerik dosyalari (questions.js, lessons.json ve app.js icindeki not blogu) kaynak committe bulunur.
