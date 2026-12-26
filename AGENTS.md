# Israbyte IT — инструкция для будущих правок

**[Контрольная точка Studio · 7c62f24](docs/checkpoint.md)** · Новые задачи начинайте с актуального main. Для проверки используйте отдельную ветку от main и защищённое превью. Старые инструкции по веткам ниже относятся к моменту их создания.

Проект владельца Павла: https://israbyte.net/. Начинайте с этого файла, затем читайте **только** нужные строки кода/документы из карты ниже. Не пересоздавайте проект и не сканируйте весь репозиторий без причины.

## Неприкосновенные правила
- Сохранять утверждённый бренд, шесть фирменных палитр, независимые варианты трёх логотипов, плавные переходы, адаптивность, иврит RTL, русский и английский LTR. Не менять несвязанные функции, анимации и тексты. Не придумывать SLA, цены, контакты и реквизиты.
- `main` — публичный production, только проверенный PR из ветки проверки или релиза от main. Сначала выяснить текущие HEAD и незавершённые изменения; не сбрасывать чужие черновики, не форсировать push, не отключать правила защиты. `admin-preview` — отдельный защищённый редактор/API. **Никогда не вливать всю эту ветку в публичную.** Общие правки переносить выборочно в обе среды и проверять.
- Статические HTML/CSS/JS, без сборщика, npm-зависимостей, базы данных. Не добавлять фреймворк, аналитику, внешние скрипты, cookies, новые платные сервисы и разрешения без согласования. Не редактировать DNS почты.
- Не читать, передавать или коммитить секреты. Нет админки в production. Не ослаблять CSP, аутентификацию, проверки Origin, валидацию или фиксированный путь записи ради удобства.
- Любые функциональные правки — сначала preview, затем PR, проверка и публикация по согласованию. Документацию обновлять вместе с изменением, включая эту карту при необходимости.

## Карта по задачам

| Что требуется | Начать с |
|---|---|
| Текст, контакты, SLA, футер, перевод | `assets/content.js`, `assets/site.js` → [Редактор](docs/editor-workflow.md) |
| Палитра, логотип, фото, порядок блоков | `assets/appearance.js`, `assets/appearance-spec.js` → [Оформление](docs/appearance-workflow.md) |
| Главная / секции / SEO | `index.html`; страницы `services/{business,equipment,home}/index.html` → [Архитектура](docs/architecture.md) |
| Базовый стиль / эффекты / логотип-меню | `assets/site.css` → `premium.css` → `brand-experience.css`; `premium.js`, `brand-experience.js` |
| Многослойная главная, панели и мобильные тарифы | `assets/chapter-deck.js`, `assets/chapter-deck.css`, `index.html` → [Архитектура](docs/architecture.md) |
| Язык, плавность, навигация, WhatsApp | `assets/site.js`, `assets/brand-experience.css` |
| Редактор и API (только admin-preview) | `editor/{index.html,editor.js,appearance-editor.js,editor.css}`, `api/editor.js` → [Администрирование](docs/admin-setup.md) |
| GitHub, Vercel, DNS, откат | [Публикация](docs/deployment.md), [Безопасность](SECURITY.md) |
| SEO, счётчики, реклама, конверсии | [Продвижение](docs/marketing-roadmap.md): сначала согласовать сбор, стоимость и правила площадок; WA-клик ≠ лид |
| Проверки, оставшиеся задачи | [Тестирование](docs/testing.md), [Дорожная карта](docs/admin-roadmap.md) |

При добавлении ключа перевода согласовать все три словаря, HTML, JS, редактор и серверную валидацию. При добавлении поля оформления согласовать схему/defaults/миграцию, JSON, применение на сайте, редактор и тесты. Не парсить данные через eval. Сохранять контракты файлов.

## Перед завершением
Проверить diff и синтаксис только изменённых файлов; для редактора `node --test tests/*.cjs` в admin-preview. Проверить desktop/mobile, три языка и RTL, клавиатуру, reduced motion, нужные ссылки, консоль/сеть. Убедиться, что production не содержит editor/api, а preview защищён. Опубликовать только относящийся к задаче diff. В ответе указать файлы, коммит/PR, результаты и ограничения. Подробнее — [README](README.md).

## 22.12.2026 — approved V1 release baseline
- Owner selected the original Depth & Light V1 (`f6c73e8e1b0cea582c13c79931bc05a293aa4d35`) as the public visual baseline. See [V1 design and release](docs/depth-light-v1.md).
- Preserve V1 layered scenes and logo menu. Do not introduce a full-screen circle, ellipse, geometric wipe, or the rejected V5. The later graphic-correction pack must be validated and integrated separately. Keep the private review UI out of public production.

## 25.12.2026 — V1 stability candidate
See [chapter stability contract](docs/chapter-stability-2026-12-25.md). Do not return to document-height-dependent chapter scrolling, fixed-vs-flow transition geometry or partial edge scrub. Preserve one viewport stage, local content overflow, one gesture per chapter, original visual layers, and the snapshot branch.

## 25.12.2026 — V1 enhanced candidate
Owner approved the fixed stage at `0b5fe0dd3aa061fe1d3c1e520078dbbc4a90ce37`. See [enhanced motion and requests](docs/v1-enhanced-2026-12-25.md). Preserve the approved stability snapshot. Use cut layers inside the fixed stage (no geometric page wipe). Prepared requests are client-only, localized and editable, and must never submit to a backend or silently send a message.

## 26.12.2026 — cinematic routing candidate
See [fixed-time assembly and route continuity](docs/v1-cinematic-2026-12-26.md). Preserve the V1 Enhanced snapshot; the three service drill-downs are branches of the fixed stage, not additional sequential stops. Preserve canonical standalone service routes, data-i18n keys and the single shared form. Never tie animation progress to scroll distance or reintroduce circle wipes. All normal incoming layers settle on the fixed 1580ms schedule.

## 26.12.2026 — persistent preview and compact dock
Cinematic d23084e was approved and merged via PR #14. Use branch `preview` for the owner’s persistent review URL (https://israbyte-landing-git-preview-israbyte-projects-09633688.vercel.app/). The compact dock and B2B graphics handoff are in [compact dock brief](docs/v1-compact-dock-2026-12-26.md); retain the fixed stage, the 1580ms clock and the same navigation semantics.

## 26.12.2026 — bidirectional scroll repair
See [gesture and viewport contract](docs/v1-scroll-2026-12-26.md). Do not suppress deliberate reversals during an active transition, or treat stale form focus as a global wheel lock. Native reading and explicit link/history intents take priority. Preserve the 1580ms timeline.

## 26.12.2026 — B2B server room asset repair
The owner supplied the corrected registered base and two door plates. See [B2B asset release](docs/v1-b2b-assets-2026-12-26.md). Keep the original canvas, motion, old LED masks attached to the corresponding doors, and the unchanged foreground. The stable production rollback point before this release is main 96591b0.

## 26.12.2026 — isolated Light Study preview
See [light study contract](docs/v1-light-study-2026-12-26.md). Branch `light-study` uses production baseline; existing Counterpoint preview remains untouched. B2B lamp and Hardware power mattes use registered local opacity only. Review mobile CTA and EN↔HE layout before promotion; never insert reference video.

- First-frame gate: local lighting lifecycle in `assets/light-lifecycle.js`; dark-first before image decode and before incoming chapter paint, never reset on commit or departure. Run the new temporal regression tests; inspect initial/middle/final frames, not only final screenshot. See the updated Light Study contract.

## 26.12.2026 — phone layout preview
For viewports up to 760 CSS pixels see [phone navigation and acceptance](docs/phone-layout.md). Normal document scrolling, native history and one menu replace the fixed chapter deck on phones only. Keep the desktop chapter timings, translations and image registration.

## 26.12.2026 — Studio preview
Production snapshot `snapshot/stable-93e0d83`. Branch `studio` is isolated for owner review. Do not promote automatically. See [Studio changes and photo brief](docs/studio-preview.md) for the sixth chapter, control handoff, shared artwork, service shortcuts, and photo handoff.

## Studio — одна панель и звук серверной
Актуальные правила превью описаны в [Studio](docs/studio-preview.md). На компьютере #chapter-dock живёт в шапке, при ширине до 760px используется мобильное меню. При отключённой анимации не включать мерцание и звук. Звук запускает только пользователь отдельной кнопкой. Изменения ветки studio не продвигать в main без нового согласования.
