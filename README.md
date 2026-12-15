# Israbyte IT Landing Page (`israbyte.net`)

Трехъязычный лендинг (`HE` с RTL / `RU` / `EN`) в фирменном стиле брендбука **Israbyte IT**.

## Автопубликация на `israbyte.net` (GitHub + Vercel)

1. Создайте новый репозиторий `israbyte-landing` в GitHub (`Merlinpach`) и загрузите в корень файл `index.html`.
2. В панели Vercel (`pasha-6033`) нажмите **Add New… → Project**, выберите `Merlinpach/israbyte-landing` и нажмите **Deploy**.
3. В настройках проекта Vercel откройте **Settings → Domains**, добавьте `israbyte.net` и `www.israbyte.net`.
4. При необходимости в панели управления DNS домена (Google / Squarespace) укажите:
   - `A` для `@` → `76.76.21.21`
   - `CNAME` для `www` → `cname.vercel-dns.com`
