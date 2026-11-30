# AeroGuard merkezi kayıt altyapısı

Bu klasör, HG-722 uygulamasının yönetici/eğitmen paneline geçiş için Supabase veritabanı şemasını içerir.

## Mevcut durum

- Canlı uygulama şu anda sınav geçmişini tarayıcıdaki `hg-progress` anahtarı altında yerel olarak tutar.
- Bu SQL dosyası merkezi kullanıcı profilleri ve sınav oturumları tablolarını oluşturur.
- Şema tek başına mevcut tarayıcı kayıtlarını sunucuya taşımaz ve henüz uygulamaya giriş/üyelik ekranı eklemez.
- Merkezi panele geçiş, bir Supabase projesi oluşturulup uygulama bağlantı bilgileri sağlandıktan sonra tamamlanacaktır.

## Kurulum

1. https://supabase.com adresinde bir proje oluşturun.
2. Proje panelinde **SQL Editor** bölümünü açın.
3. `schema.sql` dosyasının tamamını SQL Editor'e yapıştırıp çalıştırın.
4. **Authentication → Providers** bölümünde Email sağlayıcısını etkinleştirin.
5. **Project Settings → API** bölümünden Project URL ve anon/public key değerlerini alın. Bunlar istemci yapılandırmasında kullanılabilir; **service_role anahtarını tarayıcıya veya GitHub Pages deposuna kesinlikle koymayın.**
6. İlk yönetici hesabını oluşturduktan sonra, Supabase SQL Editor'de aşağıdaki komutu kendi hesap e-posta adresinizle çalıştırın:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where id = (
  select id from auth.users
  where email = 'YONETICI_EPOSTA_ADRESI'
);
```

Bu işlem yalnızca ilgili hesabı yönetici yapar. Eğitmen rolü için aynı komutta `'instructor'` kullanılır.

## Güvenlik modeli

- Yeni kullanıcılar otomatik olarak `student` rolü alır.
- Öğrenci yalnızca kendi profilini ve kendi sınav kayıtlarını okuyabilir.
- Öğrenci yalnızca kendi kullanıcı kimliğiyle sınav kaydı ekleyebilir.
- Yönetici ve eğitmen profilleri tüm öğrenci profillerini ve sınav kayıtlarını okuyabilir.
- Tarayıcı tarafında rol yükseltme, sınav kaydı güncelleme veya silme izni yoktur.
- Row Level Security (RLS) tüm tablolarda etkindir.

## Sonraki entegrasyon adımı

Supabase proje URL'si ve anon/public key uygulamaya bağlandıktan sonra:
1. E-posta/şifre ile giriş ve hesap oluşturma,
2. Sınav tamamlandığında merkezi `exam_attempts` tablosuna kayıt gönderme,
3. Yönetici/eğitmen ekranında öğrenci listesi, sınav geçmişi ve başarı analizleri,
4. Yerel kayıtları dışa aktarıp merkezi sisteme güvenli aktarma

adımları tamamlanacaktır.
