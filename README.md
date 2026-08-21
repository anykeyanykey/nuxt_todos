# Nuxt TODO

SPA на Nuxt 4 + TypeScript + ручной SCSS, без UI-библиотек и CSS-фреймворков.

Рендеринг клиентский (`ssr: false`). Nitro всё равно поднимается, но только
чтобы отдавать оболочку приложения и `/api`, который здесь играет роль
бэкенда-заглушки. Пока грузится бандл, показывается
`app/spa-loading-template.html`.

## Стек

- Nuxt 4.5 / Vue 3.5 / Vite
- SCSS (`sass-embedded`, modern `@use` / `@forward`)
- Vitest (unit-тесты черновика, истории, store)

## Быстрый старт

Скопируйте переменные окружения (файл не коммитится):

```bash
cp .env.example .env
```

Приложение: http://localhost:3000 (хост-порт задаётся `NUXT_PORT` в `.env`).
Dev- и prod-контейнеры слушают один порт — одновременно их не поднимать.

### Docker: разработка

Сервис `app`, stage `development`. Исходники примонтированы, HMR работает
(на Windows/macOS — через polling).

```bash
docker compose up --build
```

### Docker: продакшн

Сервис `app-prod` (профиль `prod`), stage `production`. В образ попадает только
standalone-сборка Nitro (`.output`), без исходников и `node_modules`.

```bash
docker compose --profile prod up --build app-prod
```

### Docker: тесты

В prod-образе нет исходников и `node_modules` — Vitest там не запустить.

```bash
docker compose run --rm app npm test
```

Если контейнер `app` уже поднят:

```bash
docker compose exec app npm test
```

### Без Docker

Нужен Node `^22.19` / `^24.11` / `>=26`.

```bash
npm install
npm run dev
```

## Скрипты

| Команда | Назначение |
| --- | --- |
| `npm run dev` | dev-сервер с HMR |
| `npm run build` | продакшн-сборка в `.output` |
| `npm run preview` | локальный просмотр собранного приложения |
| `npm start` | запуск собранного сервера (`node .output/server/index.mjs`) |
| `npm run typecheck` | проверка типов (`nuxt typecheck` / `vue-tsc`) |
| `npm test` | unit-тесты (Vitest, один прогон) |
| `npm run test:watch` | unit-тесты в watch-режиме |

## Переменные окружения

`.env` не коммитится, эталон лежит в `.env.example`. Nuxt автоматически мапит
`NUXT_*` на `runtimeConfig`, поэтому отдельного слоя конфигов не требуется:

| Переменная | Куда попадает | Доступна на клиенте |
| --- | --- | --- |
| `NUXT_PUBLIC_APP_NAME` | `runtimeConfig.public.appName` | да |
| `NUXT_PUBLIC_API_BASE` | `runtimeConfig.public.apiBase` | да |
| `NUXT_PUBLIC_LOCALE` | `runtimeConfig.public.locale` (`ru` / `en`) | да |
| `NUXT_API_SECRET` | `runtimeConfig.apiSecret` | нет |
| `NUXT_HOST` / `NUXT_PORT` | адрес и порт сервера | — |

## Структура

```
shared/              # общий код app и server (алиас #shared)
  i18n/              # словари ru/en и t('key', { param })
  types/todo.ts      # доменные типы
  utils/todo.ts      # правила валидации и фабрики черновика
server/
  utils/             # in-memory хранилище, разбор и проверка payload
  api/todos/         # REST: index.get|post, [id].get|put|delete
app/
  repositories/      # TodoRepository, HttpTodoRepository,
                     # BroadcastingTodoRepository
  composables/       # useTodoRepository, useTodoEditor, useDraftHistory,
                     # useTodoSync, useFocusTrap, useBodyScrollLock
  utils/             # патчи undo/redo, бэкап черновика, шорткаты
  plugins/i18n.ts
  components/
    app/             # AppNavigationIndicator — глобальный прогресс навигации
    todo/            # TodoList, TodoForm → TodoItemList → TodoItem
    ui/              # UiModal + обёртки UiAlertModal / UiConfirmModal;
                     # UiButton, UiField + UiInput / UiTextArea / UiCheckbox;
                     # UiIcon, UiTooltip
  pages/
    index.vue        # каталог списков
    todos/[id].vue   # создание (id = new) и редактирование
  layouts/default.vue
  error.vue
  spa-loading-template.html
  assets/styles/
    abstracts/       # токены и миксины, без CSS-вывода
    base/            # reset и типографика
    main.scss        # глобальный слой
nuxt.config.ts
Dockerfile           # base -> deps -> development | builder -> production
docker-compose.yml
```

### Как разложены слои

- **Домен** (`shared/`) не знает ни про HTTP, ни про Vue. Правила валидации
  черновика лежат там же и вызываются и формой, и обработчиком API, поэтому
  клиент и сервер не могут разойтись в проверках. Тексты UI и ошибок API —
  словари в `shared/i18n`; `t('catalog.title')` подставляет плейсхолдеры
  `{name}`. Локаль задаётся `NUXT_PUBLIC_LOCALE` (`ru` по умолчанию, есть `en`).
- **Транспорт** спрятан за интерфейсом `TodoRepository`. Страницы и
  composables зависят от контракта, а не от `$fetch`. Композиционный корень
  `useTodoRepository` оборачивает HTTP-клиент в `BroadcastingTodoRepository`:
  после успешной мутации он шлёт событие в `BroadcastChannel` соседним вкладкам
  и сбрасывает кэш `todos` в текущей.
- **Состояние редактирования** живёт в `useTodoEditor`: он не знает про роутинг
  и разметку, а различает создание и редактирование по наличию исходного
  списка. Навигацию после сохранения делает страница. История undo/redo — цепочка
  патчей (не полные копии), плюс отложенный бэкап черновика в `localStorage`
  с версией схемы: после перезагрузки предлагается восстановление.
- **Компоненты** не ходят в сеть: получают данные через props и сообщают о
  намерениях через события.

`Todo` — именованный список дел: `title` + `items[]` (`id`, `text`, `done`).
Пункты правятся в черновике формы и уходят на сервер одним сохранением.
Последняя пустая строка в редакторе — только UI: отдельной кнопки «добавить»
нет, пустые пункты при сохранении отбрасываются. На главной открытые списки
идут первыми, полностью выполненные — внизу; на карточке превью первых трёх
пунктов и счётчик `сделано/всего`.

Форма разложена по ответственности: `TodoForm` — название и кнопки,
`TodoItemList` — набор пунктов, `TodoItem` — одна строка (`UiCheckbox` +
`UiTextArea` + удаление).

Хранилище — `Map` в памяти процесса: данные сбрасываются при перезапуске и не
шарятся между инстансами. Это заглушка вместо БД, изолированная в
`server/utils/todo-store.ts`.

### API

| Метод | Путь | Ответ |
| --- | --- | --- |
| `GET` | `/api/todos` | список, новые сверху |
| `POST` | `/api/todos` | `201` с созданным списком |
| `GET` | `/api/todos/:id` | список или `404` |
| `PUT` | `/api/todos/:id` | обновлённый список, `404` или `409`, если `updatedAt` устарел |
| `DELETE` | `/api/todos/:id` | `204` или `404` |

Невалидный payload — `422` с телом `{ data: { errors } }`, где `errors`
разложены по полям; форма подсвечивает их поверх собственной проверки.
`PUT` без актуального `updatedAt` — `409`, чтобы вкладка со старым снимком не
затёрла чужие правки.

Главная и редактор слушают канал через `useTodoSync`: каталог перезапрашивается,
удалённый в соседней вкладке список закрывается модалкой, конфликт грязного
черновика спрашивает, чью версию оставить.

### Соглашения по стилям

- Глобально подключается только `main.scss` (reset + типографика).
- Стили компонента живут в его `<style lang="scss" scoped>` и подключают токены
  явно: `@use '~/assets/styles/abstracts' as a;`. Глобальная инъекция через
  `additionalData` не используется — она создаёт циклические импорты в самих
  партиалах и скрывает зависимости файла.
- Именование классов — BEM.

### Контролы формы

`UiField` — обвязка поля: подпись, подсказка, текст ошибки и генерация id, чтобы
`label` указывал на контрол, а `aria-describedby` — на подсказку и ошибку. Сам
контрол приходит через слот и получает эти id как slot props, поэтому связка
доступности написана один раз, а не в каждом компоненте.

Поверх неё `UiInput`, `UiTextArea` и `UiCheckbox`. У чекбокса своя разметка
(бокс и подпись в строку), но подсказку и ошибку он берёт у `UiField` — просто не
передаёт ему `label`. Нативный `input` не подменяется на `div`: `appearance: none`
убирает системный вид, но семантика, Space и участие в форме остаются.

Все три ставят `inheritAttrs: false` и раскладывают `$attrs` на сам контрол, а не
на обёртку — иначе `autocomplete`, `maxlength` или `data-*` попадали бы на
внешний `div`. Невалидное состояние стилизуется через `[aria-invalid='true']`:
атрибут всё равно нужен для скринридеров, так что отдельный класс-модификатор
был бы вторым источником правды.

Общий вид кнопок и полей задают миксины `control-surface` и `focus-ring` из
`abstracts`, поэтому рамки, радиусы и фокусные обводки совпадают.

### Модальные окна

`UiModal` — единственная реализация поведения: `Teleport` в `body`, focus-trap,
Esc, клик по подложке, блокировка прокрутки фона, атрибуты доступности. Она не
знает, что именно показывает — контент приходит через слоты `default` и `footer`.

Сценарные окна собраны композицией, а не наследованием: `UiAlertModal`
(сообщение об ошибке, `role="alertdialog"`) и `UiConfirmModal` (вопрос с двумя
ответами) — тонкие обёртки над базой. Так у каждой свой узкий контракт в props и
события в терминах предметной задачи (`confirm` / `cancel`), а не в терминах
модалки. Третий вид, например ввод строки, добавляется так же.

Что настраивается: `closeOnBackdrop` и `closeOnEsc` (оба включены по умолчанию),
`showClose`, `role`, заголовок. Начальный фокус можно задать атрибутом
`autofocus` на любом элементе внутри — в окне подтверждения он стоит на
«Отмене», это безопасный выбор для необратимых действий.

Мобильные размеры считаются в `dvh`/`dvw`: на телефоне видимая область меняется
при появлении панелей браузера, и `vh` увёл бы часть окна под них. Плюс
`overscroll-behavior: contain` на панели, чтобы прокрутка не «протекала» на
страницу под окном.
