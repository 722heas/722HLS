# HG 722 — bağımsız masaüstü tasarımı

Bu klasör, mevcut üretim uygulamasından bağımsız masaüstü arayüzü çalışmaları içindir.

## Önizleme adresleri
- `Desktop.html` — ilk tasarlanacak ana sayfa
- `Soruhavuzu.html` — sonraki aşama
- `Notlar.html` — sonraki aşama
- `Pratikbilgiler.html` — sonraki aşama

## Ortak dosyalar
- `desktop.css` — yalnızca bu klasördeki sayfaların stilleri
- `desktop.js` — yalnızca masaüstü önizlemesinin küçük etkileşimleri

Bu dosyalar ana uygulamanın `index.html`, `styles.css`, `app.js` dosyalarını değiştirmez. Sayfalar onaylanmadan üretim uygulamasına entegrasyon yapılmayacaktır.
