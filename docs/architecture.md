# Архитектура и карта проекта

Дата сверки: 16.12.2026. Относительные пути — от корня репозитория. Основная версия является статическим сайтом без сборки. Не вводить CMS или новый стек ради обычной правки.

## Контур системы

```mermaid
flowchart LR
  Visitor[Посетитель] --> Live[israbyte.net / main]
  Live --> WA[WhatsApp или контакты]
  Owner[Владелец] --> Admin[admin-preview / editor]
  Admin -->|защищённый API| Review[content-review]
  Review --> Preview[Vercel Preview]
  Preview -->|проверка и PR| Main[main]
  Main --> Live
```

Производственный сайт не обращается к GitHub API. Посетитель читает публичный контент; запрос формируется в браузере и открывает WhatsApp для отправки самим посетителем, не отправляется на сервер Israbyte. Публичный сайт не имеет базы учётных записей, хранения заявок или платёжной системы. Админский контур имеет отдельную авторизацию; его код только в admin-preview.

## Маршруты

| URL | Исходник | Содержимое |
|---|---|---|
| / | `index.html` | Шапка, hero/логотип, SLA, услуги, планы, запрос, контакты, футер |
| /services/business/ | `services/business/index.html` | B2B, инфраструктура, Help Desk |
| /services/equipment/ | `services/equipment/index.html` | ПК, серверы, оборудование |
| /services/home/ | `services/home/index.html` | B2C, домашние клиенты |
| /editor/ | `editor/index.html` | Только admin-preview |
| /api/editor | `api/editor.js` | Только admin-preview, Vercel Function |

Главная: `#services` — интерактивная витрина, `#plans` — тарифы и `#sla`, `#quote` — запрос, `#contact` — контакты. Hero и контакт фиксированы; порядок промежуточных блоков задаёт схема оформления. Ссылки на услуги используют отдельные страницы; не ломать глубокие URL. HTML содержит исходный иврит и SEO title/description: при смысловом изменении контента проверить их отдельно, т.к. редактор не синхронизирует их автоматически.

## Файлы клиента и порядок исполнения

| Файл | Ответственность |
|---|---|
| `assets/preload.js` | Ранняя загрузка, класс premium-loading с аварийным снятием |
| `assets/site.css` | Базовая сетка, адаптивность, типографика, компоненты |
| `assets/premium.css` | Премиальная подсветка, фон, декоративные эффекты |
| `assets/brand-experience.css` | Поздние переопределения: шапка, объёмный портал-логотип, круговое меню, витрина, View Transitions |
| `assets/content.js` | Единый словарь трёх языков, без исполняемой бизнес-логики |
| `assets/appearance-spec.js` | Общая схема и палитры, defaults, проверка, нормализация, merge, сериализация (браузер и Node) |
| `assets/appearance.js` | Текущее сохранённое оформление, только данные |
| `assets/site-appearance.js` | CSS-переменные, data-атрибуты, фото, независимые варианты логотипов, порядок секций |
| `assets/site.js` | Локализация, языковые переходы, меню, якоря, активная секция, canvas, запрос WhatsApp, preview bridge |
| `assets/premium.js` | Reveal/spotlight, параллакс при прокрутке, ограничение эффекта по настройкам |
| `assets/brand-experience.js` | Управление раскрытием шапки/портала, pointer parallax и выбор панелей услуг |
| `assets/israbyte-brand-*.png` | Оригинальные горизонтальные и вертикальные версии бренда |
| `assets/israbyte-favicon.png` | Иконка |
| `assets/premium-server.webp`, `service-equipment.webp`, `service-home.webp` | Исходные фото |

CSS загружается site → premium → brand-experience; читать каскад в этом порядке. Preload запускается отдельно, остальные скрипты defer в последовательности content → appearance-spec → appearance → site-appearance → site → premium → brand-experience. Новая страница подключает те же общие файлы и корректные абсолютные URL. Не добавлять inline script: CSP запрещает.

## Данные и локализация

`content.js` содержит `const translations = {...};` с JSON-совместимым объектом he/ru/en. Все языки имеют одинаковый набор ключей; текст подставляется через `data-i18n` и `data-i18n-placeholder`, не через произвольный HTML. `setLanguage()` выставляет lang/dir, текст и защищённые контактные href. `detectInitialLanguage()` читает `israbyte_lang` из localStorage, затем navigator.languages (fallback HE). `switchLanguage()` отвечает за анимированную смену.

Общие значения всех трёх словарей: ft_brand, ft_mobile, ft_office, ft_email, ft_telegram, ft_website, ft_copyright. Реквизиты ft_reg локализованы. SLA и статус: card_status, m1_label…m4_label, m1_val…m4_val, sla1_t/sla1_d и соседние ключи. Точное значение всегда брать из текущего словаря, а не из документа. Никаких обещаний или цен без утверждения владельца.

Данные оформления имеют собственную схему и файл; см. [Оформление](appearance-workflow.md). Эффект применения сообщает событие `israbyte:appearance`, на которое подписаны другие скрипты. Редакторские черновики отправляются только в same-origin iframe с `?editorPreview=1`: сообщения editor:content, editor:appearance и editor:ready; перед обработкой проверяются origin/source. Не превращать preview bridge в общедоступный интерфейс записи.

## Движение и управление

- `switchLanguage` / `setLanguage`: native View Transitions, а при отсутствии — WAAPI/FLIP; переход между RTL и LTR зеркалит позиции hero/logo/header/nav, RU/EN — мягкое затухание. На узком экране адаптация без полной боковой перестановки. Сохраняется текущая секция при переключении.
- `brand-experience.js`: `[data-brand-disclosure]`, `#brand-portal`, `[data-open-brand]`; состояния открытия/закрытия, взаимное закрытие, Escape, внешний клик. Плавное круговое погружение и возврат — основная концепция; не возвращать видимую прямоугольную рамку.
- Витрина главной: три исходных `.service-panel` в обычном вертикальном потоке, без скрывающих их вкладок.
- Анимированная сеть, pointer parallax, spotlight, reveal и scroll работают только согласно текущей настройке motion и системному reduced motion; не делать безусловные длительные циклы. `site.js` обрабатывает отмену плавной прокрутки при пользовательском вводе.

## Контракты при расширении

Добавление новой строки: одинаковый ключ во всех языках, data-i18n, проверка исходного текста/SEO, группировка редактора и серверная схема. Добавление поля оформления: spec.defaults/choices/validate/normalize, применение, редактор, тесты, совместимость старых черновиков. Добавление страниц: форма, навигация, футер, SEO и preview pagePaths редактора; проверить обе ветки. Не менять все файлы, когда достаточно отдельного значения.

Кроссплатформенный слой: `assets/mobile-compat.css` загружается после `brand-experience.css` на всех четырёх публичных страницах. В нём сосредоточены цветовая схема браузера, fallback масок, touch-адаптация и мобильная навигация; не дублировать эти правила в старых CSS.

### One-page и SVG scroll-mask (20.12.2026)
Главная снова единая длинная страница. Пять настоящих секций находятся в обычном DOM-потоке, в порядке редактора; все три направления услуг и все тарифы доступны одновременно, включая мобильную версию. Нет нижней панели глав, скрытых экранов и перехвата wheel/touch. Модуль `assets/chapter-deck.js` и `assets/chapter-deck.css` сохраняет исторические имена файлов, но теперь только оформляет one-page и анимирует границы секций. На обычном нативном scrollY конец уходящей и начало входящей секции визуально удерживаются на экране; Круглая SVG-маска раскрывает реальный контент входящей секции (в предыдущей версии использовались 30 прорезей). Для ускорения непрозрачная alpha-маска заменена эквивалентным геометрическим SVG clipPath: один path на кадр вместо 90 обновлений атрибутов, а координаты реальных границ кэшируются до reflow. Дополнительная дистанция прокрутки (46% высоты области между экранами, 20% в subtle) замедляет эффект; при движении вверх результат строго обратим. Прозрачные PNG заголовков подготавливаются и декодируются асинхронно в периоды без прокрутки; если изображение ещё не готово, маскируется исходный HTML без задержки. Кэш сбрасывается при смене языка, оформления, размеров и загрузке шрифта. Во время перекрытия секций приостанавливаются декоративные анимации и сетка canvas, затем они восстанавливаются; длинная уходящая секция обрезается до видимой области. По завершении маска и PNG убираются, исходные секции прокручиваются обычно. Фокус клавиатуры сохраняет доступ к реальному контенту. Hash-меню и история браузера используют исходные координаты секций без визуального смещения. Футер всегда в потоке. При reduced motion, forced colors или motion off дополнительных дистанций и масок нет. Без JS весь контент виден. На отдельных страницах услуг применяется только декоративный орбитальный слой, без scroll-переходов.

### Editorial layout
Сохранены утверждённые асимметричная компоновка hero, палитры, логотипы, SLA-плитки, реальное фото и плавающая карточка текста у услуг на desktop, визуальная иерархия тарифов и CTA. Внешние рамки глав и нижняя навигация удалены. На узком экране карточки услуг и тарифы идут последовательно. Радиусы зависят от data-corners; фото, тексты и палитры определяются прежней схемой. API, DNS, аналитика и бизнес-контент не затрагиваются.

### Orbital atmosphere (21.12.2026, experimental preview)
`assets/orbit-field.css` and `assets/orbit-field.js` enhance the real sections on all four public URLs with reusable layered concentric paths and two slowly rotating light arcs. The homepage's interactive logo remains unchanged; the existing service logo, service images, SLA/plans, inquiry, contact and detail pages get their own palette-driven decorative orbit. The field is aria-hidden, pointer-events:none, absolute and clipped independently. IntersectionObserver enables motion only in visible hosts; hidden documents, motion off, reduced motion and transitions pause it; without observer it is static. A single circular SVG aperture now clips the incoming real section in `chapter-deck.js` (mirrored for RTL), replacing the previous 30 slits in this experimental branch only. Cached PNG headings translate separately up to 16px during the mask and are removed on reset. No new dependencies, network calls, auth, API, analytics, SEO text or DNS changes. The previous content-review branch is retained.
