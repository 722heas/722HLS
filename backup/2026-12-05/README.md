# HG 722 yedek noktasi — 2026-12-05

Bu dal, 2026-12-05 tarihinde calisma oncesi kaynak kodu referansi olarak olusturuldu.

- Repository: 722heas/722HLS
- Kaynak dal: main
- Kaynak commit: c46656257ed93c31a02c9f924eaf7cd1db4f76e7
- Yedek dal: backup/2026-12-05-before-work
- Supabase project ref: iolwuuvevuzvjzgerhwr
- Supabase region: eu-central-1
- Supabase database engine: PostgreSQL 17

## Kaynak kodu yedegi

- Tum Git repository dosyalari bu dalin baslangic commitinde sabitlendi.
- Dort aktif Supabase Edge Function'in dagitilmis kaynak kodu backup/2026-12-05/supabase-functions/ altina alindi.
- Canli public tablo semasi, indeksler ve RLS politikalarinin yeniden kurulmasi icin snapshot: supabase-live-schema.sql
- Supabase migration dosyalarindan bilinenler ve bu yedekleme migration'i supabase-migrations/ altinda.

## Supabase canli envanteri

Aktif Edge Functions:
- content-sync (v6, JWT required)
- content-public (v6, JWT not required)
- maintenance-control (v1, JWT not required; function body performs admin authorization for writes)
- visitor-analytics (v1, JWT not required; function body performs admin authorization for stats)

Public tablolar ve snapshot satir sayilari:
- question_reports — 6
- visitor_sessions — 156
- visitor_daily_uniques — 78
- maintenance_control — 1

Toplam: 241 satir.

Storage:
- storage.buckets tablosunda bucket yok; Storage bucket dosyasi bulunmuyor.

Migration history:
- 20261203030106_create_question_reports
- 20261204120514_add_anonymous_visitor_analytics
- 20261205013345_add_maintenance_mode_control
- 20261205172922_create_private_hg722_backup_snapshot_store

Bakim modu snapshot aninda kapaliydi (enabled=false).

## Veritabani veri snapshot'i

Canli public tablolardaki 241 satirin JSONB snapshot'i, ayni Supabase projesinde private_hg722_backup.snapshots tablosuna kaydedildi.

- Snapshot ID: 313204b4-4059-4034-8122-51e1c0671912
- Label: HG 722 full public-table data snapshot 2026-12-05
- Captured at: 2026-12-05 17:29:29 UTC
- Tablo satir sayilari: question_reports 6; visitor_sessions 156; visitor_daily_uniques 78; maintenance_control 1
- private_hg722_backup semasi anon ve authenticated rollerine kapali; service_role erisimi ile sinirli.

ONEMLI: Bu snapshot ayni veritabani icindedir. Yanlislikla uygulama tablolarinda veri degisikligi/silinmesine karsi ek kurtarma noktasi saglar; ancak Supabase projesinin tamamen kaybi, hesap erisiminin kaybi veya veritabani altyapi arizasi icin bagimsiz/off-site yedek DEGILDIR.

## Henuz bagimsiz yedeklenmeyen platform verileri

- Auth kullanici kayitlari ve kimlik bilgileri: yalnizca auth.users sayisi kontrol edildi (1); sifre/hash veya token disari alinmadi.
- Supabase project secrets / environment variables: bu araclarla guvenli deger export'u yapilmadi ve GitHub'a yazilmadi.
- Supabase platform ayarlari, e-posta sablonlari, OAuth ayarlari, API keys ve billing/plan ayarlari: tam yedeklenmedi.
- Storage: bucket bulunmadigi icin bucket dosyalari yok.
- Supabase tarafindan yonetilen otomatik fiziksel backup/PITR: bu yedekleme islemi sirasinda dogrulanmadi.

## Tam felaket kurtarma icin kalan is

Supabase Dashboard veya Supabase CLI/pg_dump ile private bir bilgisayara/guvenli depoya bagimsiz database dump alinmali. Auth kullanicilari ve platform ayarlari ayri kontrol edilmeli. Secrets degerleri parola yoneticisinde saklanmali; Git deposuna veya bu yedek dalina kesinlikle eklenmemeli.

Bu dal public repository icindedir. Bu nedenle sadece kaynak kodu, sema ve secrets icermeyen envanter notlari bulunur. Gercek kullanici verilerinin snapshot'i public GitHub'a konulmamistir.

Not: Soru havuzu ve ders notlarinin asil icerik dosyalari (questions.js, lessons.json ve app.js icindeki not blogu) kaynak committe bulunur.
