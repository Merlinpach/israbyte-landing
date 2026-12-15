# Админский контур

Код только в admin-preview: [editor/](https://github.com/Merlinpach/israbyte-landing/tree/admin-preview/editor), [api/editor.js](https://github.com/Merlinpach/israbyte-landing/blob/admin-preview/api/editor.js). Публичный репозиторий: исходники могут быть видны, секреты — никогда. Production не должен содержать этих маршрутов. Возможность редактирования определяется сервером, не скрытой кнопкой.

## Реализация

| Уровень | Механизм |
|---|---|
| Сеть | Vercel Authentication (Standard Protection) на Preview; production открыт |
| API config | Работает только VERCEL_ENV=preview и VERCEL_GIT_COMMIT_REF=admin-preview, оба секрета должны быть корректны; иначе fail closed 503 |
| Сессия | Подписанная HMAC cookie __Host-israbyte_admin; 1800 секунд, Secure, HttpOnly, SameSite=Strict, Path=/; сравнение timing-safe |
| POST | JSON, same-origin/Host и проверки Sec-Fetch-Site; лимит тела 1500000 байт |
| Запись | Только Merlinpach/israbyte-landing, content-review, assets/content.js или assets/appearance.js |
| Данные | Проверка точного формата/схемы, языков, общих контактов, допустимой длины, фото и порядка секций |
| Конкуренция | Трёхстороннее сравнение baseline/draft/current, конфликт 409, SHA файла GitHub для optimistic concurrency |
| Выход | Удаление cookie в браузере. Уже скопированная cookie может быть валидна до срока; смена ключа отзывает все сессии |

GET сообщает состояние авторизации. POST actions: login, logout, load, submit, load-appearance, submit-appearance, publication-state. Последний action читает точные HEAD main/content-review, сравнение, Vercel commit status и существующий PR; панель показывает узкое состояние и ведёт в GitHub для ручного подтверждения. Только при чистом отставании review перед записью API может выполнить безопасный fast-forward content-review к main (force=false, без потери черновиков). API не принимает произвольный путь или ветку, не мержит PR и не публикует в main. Токен GitHub остаётся на сервере. Имена действий и коды ошибок сверять с исходником при изменениях. Никаких внешних БД.

## Конфигурация / восстановление — только владелец

- Два именных server-side environment variables в Vercel только Preview конкретной ветки admin-preview: ISRABYTE_ADMIN_KEY (32 случайных криптографических байта, 64 hex-символа), ISRABYTE_GITHUB_TOKEN (fine-grained PAT). Никаких значений в этом документе. Отдельно убедиться, что стандартные системные переменные VERCEL доступны.
- PAT: только репозиторий israbyte-landing, Contents Read and write, Metadata read; ограниченный срок жизни, минимум разрешений. GitHub не ограничивает такой PAT одной веткой: сервер фиксирует путь/ветку, а правила main защищают production. В случае компрометации сразу отозвать PAT.
- Секреты помечать sensitive, где возможно; не использовать публичные префиксы или scope Production/все Preview.
- При обновлении ключа/токена redeploy admin-preview, проверить locked → authenticated и безопасное действие load. Не проводить тестовую запись на production. При необходимости согласованный обратимый тест в review, затем отдельный коммит отмены.
- Не отключать Vercel Authentication или CSP для устранения ошибки iframe. Проверять scope, текущую ветку, cookie, Origin, статус deploy и GitHub permissions.
- При подозрении на утечку: отозвать/заменить секреты, проверить GitHub audit/историю коммитов и Vercel logs, redeploy, проверить main и review; не публиковать непроверенную ветку.

## Контракты реализации и тесты

editor.js — текстовый редактор, черновики, preview iframe, вход/API; appearance-editor.js — выбор вариантов, фото, сортировка, отдельный draft; editor.css — оформление. Shared schema appearance-spec.js используется и Node, и браузером. Текстовый контракт поддерживают site.js, editor.js и api/editor.js. При изменении структуры должны проходить node --test tests/*.cjs. См. [Тестирование](testing.md).

Текущий способ доступа не является полноценной многопользовательской CMS: нет покомпонентных ролей, серверного списка отозванных сессий, журнала логинов приложения; историю изменений предоставляет GitHub. Нет хранилища персональных данных посетителей. Не создавать новые административные возможности без согласованной модели доступа. Сохранять документ актуальным при изменениях безопасности.
