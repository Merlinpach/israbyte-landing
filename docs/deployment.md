# Публикация, инфраструктура, эксплуатация

**[Контрольная точка Studio · 7c62f24](checkpoint.md)** · Новые задачи начинайте с актуального main. Для проверки используйте отдельную ветку от main и защищённое превью. Старые инструкции по веткам ниже относятся к моменту их создания.

## Среды и ответственность

| Компонент | Текущее назначение |
|---|---|
| GitHub | Merlinpach/israbyte-landing, публичный репозиторий |
| main | Production; правила Protect production main: PR, без force push/delete |
| content-review | Исторический вариант прокрутки, отдельный PR #10 |
| admin-preview | Защищённая админская ветка; отдельный API, не вливать целиком в main |
| Vercel | Проект israbyte-landing, team israbyte-projects-09633688, Framework Other, без сборки |
| Домены | israbyte.net (основной), www.israbyte.net (redirect на основной), HTTPS |
| Preview | Vercel Authentication, включая review и admin |

Исторические design-preview/editor-preview — не действующий pipeline. Не удалять их или другие ветки без проверки/согласования. Актуальный источник настроек — GitHub и Vercel Dashboard, не старые скриншоты.

## Регламент правок / публикации

1. Проверить HEAD main, content-review и admin-preview, открытые PR/черновики и текущее состояние Vercel. Не сбрасывать review, если в нём есть чужие изменения.
2. Делать точечную правку в новой ветке от main, проверить diff с main. Общие изменения сайта, схемы и документации выборочно переносить в admin-preview для исправного preview, отдельно от админского API. Сохранять его особые vercel.json и .vercelignore.
3. Запустить нужные проверки. Дождаться Preview Ready, пройти ручные сценарии, проверить GitHub checks. Убедиться, что новые изменения не открывают API/редактор в production.
4. После утверждения открыть PR из проверенной ветки → main, проверить точный diff и checks; merge через установленную защиту, не прямым push. Не включать непроверенные изменения под видом небольшой правки.
5. Проверить production Ready, корень/страницы, редиректы, SSL и security headers. Сравнить фактическую версию с согласованным commit. Проверить, что /editor/ и /api/editor не доступны (404).
6. Синхронизировать content-review с новым main только безопасным fast-forward при отсутствии новых черновиков; при расхождении разобраться с diff. Не force push/reset.
7. В PR записать цель, файлы, результаты и ограничения; обновить карту в AGENTS.md и соответствующий документ при изменении контракта.

Документация, тесты, .github, README/AGENTS/SECURITY исключены через .vercelignore; публичная ветка также исключает editor/ и api/. Изменение только документации всё равно может инициировать Vercel deployment; визуальные файлы не меняются.

## Откат

Если release сломан: остановить дальнейшие публикации; в Vercel выбрать последний известный исправный production deployment и проверить его. Затем привести Git-источник к нужному состоянию отдельным revert PR в main (не переключать историю вручную), синхронизировать review и выборочно admin-preview. Откат deploy сам по себе не отменяет Git-изменения. Не откатывать security fixes незаметно. Зафиксировать причину и проверки.

## DNS, почта, сертификаты

Смотреть Vercel → Project Settings → Domains: оба домена должны быть валидны и иметь TLS. Vercel управляет сертификатами; не покупать второй SSL без особой причины. При сбое проверить фактические NS у регистратора и существующие A/CNAME по рекомендациям Vercel для этого проекта (не копировать устаревшие универсальные IP). Не менять MX, SPF/DKIM/DMARC, прочие TXT, NS или почтовую маршрутизацию; не подключать другой DNS-провайдер без решения владельца. Почта pasha@israbyte.net — отдельный сервис. При изменениях DNS сохранять исходную конфигурацию и проверять сайт и почту.

## Затраты и лицензии

Срез предыдущей настройки на 16.12.2026: Vercel Pro (базово $20/месяц на аккаунт/оплачиваемое место согласно плану; фактический счёт зависит от usage и мест). Включена стандартная защита/DDoS; отдельные платные защитные модули, бот-защита и rate limiting не подключались. Перед покупкой проверить тариф/usage/billing; не включать дополнительные платные функции без подтверждения владельца. Нет package.json/npm-зависимостей, React/CMS и коммерческого JS-движка; кода лицензии на такие модули не требуется. Google Fonts (Heebo, Inter) подключены внешними CSS; проверять условия соответствующих лицензий при локальном размещении/распространении. Права на фирменные логотипы, использованные фотографии и иллюстрации должны подтверждаться владельцем; факт нахождения файла в Git сам по себе не подтверждает лицензию. Не добавлять LICENSE для публичного репозитория без согласования выбранной лицензии и прав: публичный доступ не означает разрешение на произвольное переиспользование.

Если страница недоступна: Vercel deployment → domains/DNS → redirect → браузерное кэширование/SSL → console/network. Если редактирование не работает: [admin-setup](admin-setup.md), не трогать production или DNS ради исправления админки.

### Internet.nl security standards (16.12.2026)
The assessment found missing DNSSEC, IPv6, CAA, security.txt and a recommendation against inline CSS in CSP. Public DNS is hosted by eNom using the default name-services.com nameservers; these do not support DNSSEC. Vercel documentation does not currently support IPv6 for third-party custom domains. Do not add a guessed AAAA or DS record or change nameservers to chase a score. CAA restricts certificate issuance; only configure after verifying all required certificate issuers for the domain and its subdomains. Static CSS was moved from markup to site.css so production CSP can disallow inline CSS; the review branch uses the same policy. Check `/.well-known/security.txt` and its expiry (2027-12-01). No DNS or mail changes required for this release.
