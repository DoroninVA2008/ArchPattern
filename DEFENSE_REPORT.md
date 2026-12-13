# State Machine — отчёт к защите

Срез от 9 декабря 2026 года. Проанализированы файлы из `C:/Users/cyber/Desktop/ArchPattern`, где сейчас находятся `pom.xml`, `src/` и `frontend/`. Номера строк относятся к этой версии. В ней есть `frontend/src/admin/patterns/state.ts`, который используется в предпросмотре админки. Проект реализует исполняемый на сервере конечный автомат по JSON-схеме и отдельный интерактивный предпросмотр на стороне администратора.

## 1. Структура проекта

~~~text
ArchPattern/
├── frontend/
│   ├── src/
│   │   ├── admin/
│   │   │   ├── patterns/
│   │   │   │   ├── iterator.ts — Курсор предпросмотра, выбор перехода по событию и сброс.
│   │   │   │   ├── prototype.ts — Глубокое копирование схемы и выбранного узла.
│   │   │   │   ├── state.ts — Контекст карточки и три визуальных состояния.
│   │   │   │   └── strangler.ts — Переключение между mock и реальным API, фасад загрузки и публикации.
│   │   │   └── admin.ts — Загрузка, редактирование, публикация, клонирование и перерисовка.
│   │   ├── api.ts — Базовый адрес API для админки.
│   │   ├── main.ts — Действия пользователя, текущий снимок, HTTP и обновление DOM.
│   │   ├── style.css — Стили пользовательской страницы.
│   │   └── types.ts — Контракты API, определения схем и интерфейс визуального состояния.
│   ├── .gitignore — Игнорирование результатов сборки, зависимостей и локальных файлов.
│   ├── admin.html — Разметка административной страницы, редактора, статуса и предпросмотра.
│   ├── index.html — Разметка пользовательской страницы, сессии, событий и результата.
│   ├── package-lock.json — Сгенерированный npm lockfile, точные версии и целостность пакетов.
│   ├── package.json — Манифест npm, команды dev/build/preview, зависимости разработки.
│   ├── tsconfig.json — Строгая проверка и параметры TypeScript.
│   └── vite.config.ts — Два HTML-входа сборки, хост, порт и настройки preview.
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/
│   │   │       └── example/
│   │   │           └── statemachine/
│   │   │               ├── config/
│   │   │               │   ├── ApiCorsConfiguration.java — Разрешённый origin Frontend, методы и заголовки CORS.
│   │   │               │   └── DefaultSchemaInitializer.java — Публикация встроенной схемы при запуске.
│   │   │               ├── controller/
│   │   │               │   ├── AdminController.java — REST-публикация и чтение схем и метаданных.
│   │   │               │   ├── GlobalExceptionHandler.java — Преобразование исключений в HTTP-ответы.
│   │   │               │   └── StateMachineController.java — REST-маршруты сессий, событий и перезагрузки.
│   │   │               ├── exception/
│   │   │               │   ├── IllegalEventException.java — Контекст недопустимого события, текущий узел и список событий.
│   │   │               │   ├── SchemaNotFoundException.java — Ошибка неизвестного номера версии.
│   │   │               │   ├── SchemaValidationException.java — Ошибка разбора или проверки схемы.
│   │   │               │   └── SessionNotFoundException.java — Ошибка неизвестного ID сессии.
│   │   │               ├── model/
│   │   │               │   ├── EventRequest.java — Тело события и ограничение NotBlank.
│   │   │               │   ├── EventResponse.java — Результат принятого события со снимком.
│   │   │               │   ├── SchemaUploadResponse.java — Версия, ID машины, время и сообщение публикации.
│   │   │               │   ├── SchemaVersion.java — Опубликованный прототип, время и JSON-представление версии.
│   │   │               │   ├── StateDefinition.java — Неизменяемое описание узла и его переходов.
│   │   │               │   ├── StateMachineDefinition.java — Неизменяемое определение машины из JSON.
│   │   │               │   ├── StateMachineSnapshot.java — Снимок пользовательской сессии.
│   │   │               │   └── TransitionDefinition.java — Описание события и целевого узла.
│   │   │               ├── prototype/
│   │   │               │   └── StateMachinePrototype.java — Клонируемая конфигурация версии и создание экземпляров.
│   │   │               ├── repository/
│   │   │               │   ├── InstanceRepository.java — Сессии в памяти, поиск по ID и синхронизированная замена экземпляра.
│   │   │               │   └── SchemaRepository.java — Версии в памяти, счётчик и указатель последней публикации.
│   │   │               ├── runtime/
│   │   │               │   └── StateMachineInstance.java — Текущее состояние, исполнение события и получение снимка.
│   │   │               ├── service/
│   │   │               │   ├── SchemaService.java — Строгий разбор JSON, валидация, публикация и чтение версии.
│   │   │               │   ├── SchemaValidator.java — Проверки структуры схемы, уникальности и существования ссылок.
│   │   │               │   └── StateMachineService.java — Оркестрация создания, чтения, событий и reload.
│   │   │               └── StateMachineApplication.java — Точка входа Spring Boot.
│   │   └── resources/
│   │       ├── application.properties — Имя Spring Boot приложения и порт 8080.
│   │       └── default-machine.json — Начальная схема чистого запуска.
│   └── test/
│       └── java/
│           └── com/
│               └── example/
│                   └── statemachine/
│                       ├── SchemaValidatorTest.java — Модульные тесты проверки схемы.
│                       ├── SchemaVersionIsolationTest.java — Изоляция версий и согласованность параллельных операций.
│                       ├── StateMachineApiTest.java — Интеграционные HTTP-тесты сценария, ошибок и CORS.
│                       └── StateMachineInstanceTest.java — Модульные тесты переходов, Illegal и независимости экземпляров.
├── backend first rework.md — Историческое описание переработки и её проверок.
├── BACKEND.md — HTTP-контракт, CORS, клиентские сценарии и матрица ошибок.
├── CHANGELOG.md — Причины и содержание изменений Backend.
├── DEFENSE_REPORT.md — Анализ, тексты Frontend, сценарий защиты и результаты проверки.
├── pom.xml — Maven-модель, Java 21, Spring Boot, зависимости, упаковка JAR.
└── README.md — Описание Backend, требования, запуск, API и ограничения MVP.
~~~

В дерево входят 52 обнаруженных файла проекта и этот отчёт. Исключены метаданные Git, зависимости и результаты сборки. У каждого файла указано назначение. `src/main/java/com/example/statemachine/` далее называется Java-пакетом проекта, а `src/test/java/com/example/statemachine/` — пакетом тестов.

| Слой | Технологии и роль |
| --- | --- |
| Backend | Java 21, Maven, Spring Boot 3.5.7, Spring MVC и встроенный Tomcat. Jackson читает схему и сериализует ответы. Jakarta Bean Validation проверяет `EventRequest`. Репозитории работают в памяти JVM на `ConcurrentHashMap`. |
| Тесты Backend | JUnit Jupiter через `spring-boot-starter-test` и Maven Surefire. `StateMachineApiTest` поднимает Spring Boot с HTTP-сервером на случайном порте. |
| Frontend | HTML, CSS, Vanilla TypeScript 7.0.2 и Vite 8.4.0 по lockfile. Используются DOM, Fetch и FileReader. Vite собирает два HTML-входа. `npm run build` сначала запускает `tsc` в строгом режиме, затем Vite. |
| Локальное соединение | Vite dev и preview фиксируют `localhost:5173`. Spring Boot слушает порт `8080`, браузерный origin `http://localhost:5173` разрешён для `/api/**`. |

Конфигурация и манифесты описаны в [pom.xml, строки 13–45](pom.xml#L13), [package.json, строки 6–14](frontend/package.json#L6), [tsconfig.json, строки 2–24](frontend/tsconfig.json#L2), [vite.config.ts, строки 3–21](frontend/vite.config.ts#L3) и [ApiCorsConfiguration.java, строки 10–16](src/main/java/com/example/statemachine/config/ApiCorsConfiguration.java#L10).

## 2. Пользовательская часть Frontend

Разметка в `frontend/index.html`. Кнопки создания и перезагрузки стоят на строках 14–17, поля снимка на 19–28, список событий, текстовый ввод и кнопка отправки на 31–40, результат в `#result` на 43–45. Модуль `frontend/src/main.ts` привязывает эти элементы по ID на строках 1–10 и регистрирует три обработчика на 241–243. [index.html](frontend/index.html#L12), [main.ts](frontend/src/main.ts#L1)

| Действие | Где смотреть в `frontend/src/main.ts` | Как работает |
| --- | --- | --- |
| Создать сессию | `handleCreateSession`, 87–121. `fetch`, 95–97. Сохранение и отображение, 104–109. | `POST /api/sessions` без тела. Сервер генерирует UUID и привязывает новую сессию к последней схеме. UI сохраняет JSON в `currentSession` и вызывает `renderSession(data)`. |
| Хранить текущую сессию | `Session`, 15–21. `currentSession`, 37. Запись после создания на 106, события на 170, reload на 219. | Переменная хранит полный снимок в памяти текущей вкладки. Новое создание в той же вкладке заменяет снимок. Серверная запись прежней сессии остаётся в памяти Backend. Обычное обновление страницы сбрасывает переменную. |
| Показать состояние и события | `renderSession`, 58–84. `showResult`, 43–47. | Через `textContent` выводятся ID сессии и машины, номер схемы и состояние. `replaceChildren()` удаляет старые пункты, затем из `availableEvents` создаются новые `li`. Список информирует пользователя, имя события вводится вручную. |
| Отправить событие | `handleSendEvent`, 124–189. Проверки, 125–143. Запрос, 147–159. Успех, 167–180. | Проверяет наличие сессии и непустое имя. `trim()` используется только для проверки пустоты, а отправляется исходное значение `eventInput.value`. `POST` идёт по URL с `currentSession.sessionId` и JSON `{"event":"begin"}`. После `200` сохраняется `data.machine`, интерфейс перерисовывается, поле очищается. |
| Обработать `Illegal` | `showApiError`, 50–55. Ветка `!response.ok`, 161–165. Локальный тип `ApiError`, 31–34. | На `409` отображает `Illegal: <message>` и сразу выходит из обработчика. Ответ сервера содержит также `event`, `currentState` и `availableEvents` на верхнем уровне. Эта ветка читает только `status` и `message`, сохраняя прежний снимок и введённое событие. После одного отклонённого события в этой вкладке снимок остаётся верным, поскольку сервер тоже сохранил состояние. |
| Перезагрузить сессию | `handleReload`, 192–238. Запрос, 204–210. Обновление, 217–226. | Кнопка «Перезагрузить» отправляет `POST /api/sessions/{sessionId}/reload` без тела. Backend сохраняет UUID и возвращает начальное состояние последней схемы. UI заменяет снимок и очищает поле. |
| Защититься от повторных нажатий | `requestInProgress`, 40. Входные проверки на 88, 125, 193. Сброс в `finally` на 119, 187, 236. | Один флаг для трёх действий в пределах модуля. Пока запрос выполняется, следующие нажатия пропускаются. Кнопки визуально остаются доступными. |

Адрес `API_URL` на строке 12 задан прямо в пользовательском модуле. Клиент использует только три `POST` из таблицы. Маршрут `GET /api/sessions/{sessionId}` существует, однако восстановление ID после обновления страницы и чтение по прежнему ID из UI отсутствуют. Пользовательский модуль объявляет свои типы, а не импортирует одноимённые модели из `frontend/src/types.ts`. [main.ts, строки 12–40](frontend/src/main.ts#L12)

## 3. Административная часть Frontend

`frontend/admin.html` содержит блок версии и Real Backend API (12–22), файловый ввод, клонирование, публикацию, редактор и результат (25–34), элементы предпросмотра (36–42), обратную ссылку и подключение `admin.ts` (45–46). В `admin.ts` DOM-ссылки объявлены на строках 7–18, шлюз `strangler` и состояние предпросмотра `currentSchema`, `iterator`, `nodeContexts` — на 20–23. [admin.html](frontend/admin.html#L12), [admin.ts](frontend/src/admin/admin.ts#L7)

| Действие | Функции и строки | Что видит пользователь и какие данные меняются |
| --- | --- | --- |
| Загрузить опубликованную схему | `admin.ts:90–98`, `handleLoadLatest`. Вызовы `admin.ts:154–159,166`. `strangler.ts:44–57`. | При открытии, нажатии «Обновить с сервера» и смене режима выполняется загрузка. В реальном режиме сначала запрашиваются метаданные последней версии, потом определение по полученному номеру. Редактор, карточки и версия обновляются вместе. |
| Загрузить файл | `admin.ts:100–115`, обработчик `change`, `FileReader.onload` и `readAsText`. | Первый выбранный файл парсится через `JSON.parse` и сразу отображается локально. `applySchemaToUI(parsed)` вызывается без версии и без HTTP-запроса. Текст в редакторе можно менять вручную. Эти изменения читаются при публикации. |
| Опубликовать | `admin.ts:142–152`, обработчик `publishSchemaBtn`. `strangler.ts:61–83`, `publishSchema`. | Берёт текущее содержимое `schemaEditor`, парсит и отправляет JSON. После ответа `meta.version` отображается рядом с ID из `parsed`. При успехе граф перезапускается от `initialState`. В реальном режиме схему валидирует и сохраняет Backend. |
| Обновить версию и данные | `admin.ts:67–88`, `applySchemaToUI`. | Сохраняет `currentSchema`, создаёт новый `SchemaIterator` и `Map` из `GraphNodeContext` по ID узлов, форматирует JSON. Поле `versionEl` обновляется только при переданном номере, а `machineIdEl` меняется и для черновика. |
| Отобразить переходы | `admin.ts:29–48,62–64`, `renderGraph`. `iterator.ts:12–39`. | После очистки DOM для каждого исходящего перехода создаётся кнопка `event → target`. Клик вызывает `iterator.next(tr.event)` и повторный рендер. Все состояния отображаются карточками со списком своих переходов, включая состояния без переходов. Фактических линий между карточками нет. |
| Подсветить узлы | `admin.ts:50–64`. `state.ts:3–49,75–88`. | Сначала сбрасываются все контексты, потом отмечаются цели исходящих переходов, затем активируется текущий узел. Активный зелёный (`#dcfce7`), доступные за один шаг голубые (`#dbeafe`), остальные белые. При самопереходе приоритет остаётся за активным цветом. Переходы выделены доступностью кнопок, отдельной окраски рёбер нет. |
| Сбросить предпросмотр | `admin.ts:161–164`, `SchemaIterator.reset()` в `iterator.ts:38–40`. | Возвращает курсор в начало текущей схемы и заново рисует карточки. Серверная сессия при этом не используется. |
| Клонировать состояние | `admin.ts:117–140`, `SchemaProtoType.clone()` и `cloneState()` в `prototype.ts:10–43`. | Копирует схему и активный узел. Добавляет узел с новым ID и переход к нему из исходного узла, затем обновляет локальный предпросмотр. Смена серверной версии произойдёт при самостоятельной публикации. |

Маршруты между страницами — обычные HTML-ссылки (`index.html:47` и `admin.html:45`), поэтому для демонстрации следует держать вкладку старой сессии открытой. Админка и пользовательская страница обмениваются результатом через Backend. После публикации пользовательская вкладка получит новую версию при создании сессии или при её перезагрузке. Предпросмотр администратора живёт в своём `SchemaIterator`, а отображение пользовательского состояния приходит из `StateMachineSnapshot`.

## 4. Исходный код Frontend

Ниже приведено полное содержимое 15 файлов: обе HTML-страницы, все исходные TS и CSS, конфигурации Vite и TypeScript, `package.json` и `.gitignore`. Сгенерированный npm файл `package-lock.json` зафиксирован в дереве для воспроизводимой установки, его содержимое в приложение не включено. Номера строк из отчёта относятся к файлам в проекте.

### `frontend/index.html`

~~~html
<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="/src/style.css" />
    <title>State Machine</title>
  </head>
  <body>
    <main id="app">
      <h1>State Machine</h1>
      <section aria-labelledby="session-heading">
        <h2 id="session-heading">Сессия</h2>
        <div class="controls">
          <button id="create-session" type="button">Создать сессию</button>
          <button id="reload" type="button">Перезагрузить</button>
        </div>

        <dl class="session-details">
          <dt>ID сессии</dt>
          <dd id="session-id"></dd>
          <dt>ID машины</dt>
          <dd id="machine-id"></dd>
          <dt>Версия схемы</dt>
          <dd id="schema-version"></dd>
          <dt>Текущее состояние</dt>
          <dd id="current-state"></dd>
        </dl>
      </section>

      <section aria-labelledby="events-heading">
        <h2 id="events-heading">События</h2>
        <h3 id="available-events-heading">Доступные события</h3>
        <ul id="available-events" aria-labelledby="available-events-heading"></ul>

        <label for="event-input">Имя события</label>
        <div class="controls">
          <input id="event-input" type="text" />
          <button id="send-event" type="button">Отправить</button>
        </div>
      </section>

      <section aria-labelledby="result-heading">
        <h2 id="result-heading">Результат</h2>
        <output id="result" aria-labelledby="result-heading"></output>
      </section>
      <a href="/admin.html">Перейти в панель администратора →</a>
    </main>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
~~~

### `frontend/admin.html`

~~~html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>State Machine</title>
</head>
<body>    
  <main id="admin-app">
      <h1>Панель администратора</h1>

      <section>
        <h2>Опубликованная схема на сервере</h2>
        <p>
          Версия: <strong id="published-version">—</strong> |
          Машина: <strong id="published-machine-id">—</strong>
        </p>
        <button id="load-latest" type="button">Обновить с сервера</button>
        <label>
          <input id="use-real-api" type="checkbox" checked />
          Real Backend API (Душитель)
        </label>
      </section>

      <section>
        <h2>Загрузка и редактирование JSON-схемы</h2>
        <div>
          <input id="schema-file" type="file" accept=".json" />
          <button id="clone-state" type="button">Клонировать текущее (Прототип)</button>
          <button id="publish-schema" type="button">Опубликовать на Backend</button>
        </div>
        <textarea id="schema-editor" rows="12" style="width: 100%; font-family: monospace; margin-top: 8px;"></textarea>
        <output id="admin-result" style="display: block; margin-top: 8px; font-weight: bold;"></output>
      </section>

      <section>
        <h2>Визуализация State Machine (Итератор)</h2>
        <div style="margin-bottom: 10px;">
          <button id="reset-preview" type="button">Сброс в начало</button>
          <span id="preview-transitions"></span>
        </div>
        <div id="graph-container"></div>
      </section>
    </main>
    <a href="/index.html">← Вернуться в пользовательский интерфейс</a>
    <script type="module" src="/src/admin/admin.ts"></script>
</body>
</html>
~~~

### `frontend/src/style.css`

~~~css
:root {
  font-family: system-ui, sans-serif;
  line-height: 1.5;
  color-scheme: light;
  color: #000;
  background-color: #fff;
}

body {
  margin: 0;
}

main {
  max-width: 40rem;
  margin-inline: auto;
  padding: 2rem 1rem;
}

h1,
h2,
h3 {
  margin: 0 0 0.75rem;
}

section + section {
  margin-top: 1.75rem;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

button,
input {
  font: inherit;
  padding: 0.35rem 0.65rem;
}

input {
  min-width: 0;
  flex: 1 1 14rem;
}

.session-details {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 0.25rem 1rem;
  margin: 1rem 0 0;
}

.session-details dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.session-details dd:empty::before {
  content: "—";
}

#available-events {
  margin: 0 0 1rem;
  padding-left: 1.5rem;
}

label {
  display: block;
  margin-bottom: 0.25rem;
}

#result {
  display: block;
  min-height: 1.5rem;
  padding: 0.5rem;
  border: 1px solid #999;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
~~~

### `frontend/src/main.ts`

~~~ts
const createSession = document.getElementById("create-session");
const reload = document.getElementById("reload");
const sendEvent = document.getElementById("send-event");
const sessionId = document.getElementById("session-id");
const machineId = document.getElementById("machine-id");
const schemaVersion = document.getElementById("schema-version");
const currentState = document.getElementById("current-state");
const availableEvents = document.getElementById("available-events");
const eventInput = document.getElementById("event-input");
const resultatik = document.getElementById("result");

const API_URL = "http://localhost:8080/api";

// Тип данных сессии
interface Session {
    sessionId: string;
    machineId: string;
    schemaVersion: number;
    currentState: string;
    availableEvents: string[];
}

// Тип ответа при успешной отправке события
interface EventResponse {
    status: string;
    message: string;
    machine: Session;
}

// Тип ошибки Backend
interface ApiError {
    status: string;
    message: string;
}

// Хранение текущей сессии
let currentSession: Session | null = null;

// Защита от одновременной отправки запросов
let requestInProgress = false;

// Отображение результата
const showResult = (message: string): void => {
    if (resultatik !== null) {
        resultatik.textContent = message;
    }
};

// Отображение ошибки Backend
const showApiError = async (response: Response): Promise<void> => {
    const error: ApiError = await response.json();

    showResult(`${error.status}: ${error.message}`);
    console.error(error);
};

// Отображение данных сессии
const renderSession = (data: Session): void => {
    if (sessionId !== null) {
        sessionId.textContent = data.sessionId;
    }

    if (machineId !== null) {
        machineId.textContent = data.machineId;
    }

    if (schemaVersion !== null) {
        schemaVersion.textContent = String(data.schemaVersion);
    }

    if (currentState !== null) {
        currentState.textContent = data.currentState;
    }

    // Очищаем предыдущий список событий
    availableEvents?.replaceChildren();

    // Выводим актуальные доступные события
    data.availableEvents.forEach((event) => {
        const item = document.createElement("li");
        item.textContent = event;
        availableEvents?.append(item);
    });
};

// Создание новой сессии
const handleCreateSession = async (): Promise<void> => {
    if (requestInProgress) {
        return;
    }

    requestInProgress = true;

    try {
        const response = await fetch(`${API_URL}/sessions`, {
            method: "POST"
        });

        if (!response.ok) {
            await showApiError(response);
            return;
        }

        const data: Session = await response.json();

        currentSession = data;
        renderSession(data);

        showResult("Сессия успешно создана");

        console.log(response);
        console.log(data);

    } catch (error) {
        showResult("Не удалось создать сессию");
        console.error(error);

    } finally {
        requestInProgress = false;
    }
};

// Отправка события
const handleSendEvent = async (): Promise<void> => {
    if (requestInProgress) {
        return;
    }

    if (currentSession === null) {
        showResult("Сначала создайте сессию");
        return;
    }

    if (!(eventInput instanceof HTMLInputElement)) {
        return;
    }

    const eventName = eventInput.value;

    if (eventName.trim() === "") {
        showResult("Введите название события");
        return;
    }

    requestInProgress = true;

    try {
        const response = await fetch(
            `${API_URL}/sessions/${currentSession.sessionId}/events`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    event: eventName
                })
            }
        );

        // Обработка Illegal и остальных HTTP-ошибок
        if (!response.ok) {
            await showApiError(response);
            return;
        }

        const data: EventResponse = await response.json();

        // Сохраняем обновлённое состояние сессии
        currentSession = data.machine;

        // Обновляем интерфейс
        renderSession(currentSession);

        showResult(data.message);

        console.log("Отправлено событие:", eventName);
        console.log(data);

        eventInput.value = "";

    } catch (error) {
        showResult("Не удалось отправить событие");
        console.error(error);

    } finally {
        requestInProgress = false;
    }
};

// Перезагрузка текущей сессии
const handleReload = async (): Promise<void> => {
    if (requestInProgress) {
        return;
    }

    if (currentSession === null) {
        showResult("Сначала создайте сессию");
        return;
    }

    requestInProgress = true;

    try {
        const response = await fetch(
            `${API_URL}/sessions/${currentSession.sessionId}/reload`,
            {
                method: "POST"
            }
        );

        if (!response.ok) {
            await showApiError(response);
            return;
        }

        const data: Session = await response.json();

        currentSession = data;
        renderSession(data);

        if (eventInput instanceof HTMLInputElement) {
            eventInput.value = "";
        }

        showResult("Сессия успешно перезагружена");

        console.log("Сессия перезагружена");
        console.log(data);

    } catch (error) {
        showResult("Не удалось перезагрузить сессию");
        console.error(error);

    } finally {
        requestInProgress = false;
    }
};

// Обработчики нажатий кнопок
createSession?.addEventListener("click", handleCreateSession);
reload?.addEventListener("click", handleReload);
sendEvent?.addEventListener("click", handleSendEvent);
~~~

### `frontend/src/api.ts`

~~~ts
export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'
~~~

### `frontend/src/types.ts`

~~~ts
export interface StateMachineSnapshot {
  sessionId: string
  machineId: string
  schemaVersion: number
  currentState: string
  availableEvents: string[]
}

export interface NodeVisualState<T = any> {
  getBackgroundColor(): string
  getLabel(): string
  activate(ctx: T): void
  markReachable(ctx: T): void
  reset(ctx: T): void
}

export interface EventRequest {
  event: string
}

export interface EventResponse {
  status: 'SUCCESS'
  message: string
  machine: StateMachineSnapshot
}

export interface TransitionDefinition {
  event: string
  target: string
}

export interface StateDefinition {
  id: string
  transitions: TransitionDefinition[]
}

export interface StateMachineDefinition {
  id: string
  initialState: string
  states: StateDefinition[]
}

export interface SchemaMetadata {
  version: number
  machineId: string
  uploadedAt: string
  message: string
}

export interface PublishedSchema {
  version: number
  uploadedAt: string
  definition: StateMachineDefinition
}

export interface ApiError {
  status: string
  message: string
}

export interface IllegalEventError extends ApiError {
  status: 'Illegal'
  event: string
  currentState: string
  availableEvents: string[]
}
~~~

### `frontend/src/admin/admin.ts`

~~~ts
import type { StateMachineDefinition } from '../types'
import { SchemaProtoType } from './patterns/prototype'
import { SchemaIterator } from './patterns/iterator'
import { AdminStrangler } from './patterns/strangler'
import { GraphNodeContext } from './patterns/state'

const versionEl = document.getElementById('published-version')
const machineIdEl = document.getElementById('published-machine-id')
const loadLatestBtn = document.getElementById('load-latest')
const useRealApiCheckbox = document.getElementById('use-real-api') as HTMLInputElement | null
const schemaFileInput = document.getElementById('schema-file') as HTMLInputElement | null
const cloneStateBtn = document.getElementById('clone-state')
const publishSchemaBtn = document.getElementById('publish-schema')
const schemaEditor = document.getElementById('schema-editor') as HTMLTextAreaElement | null
const adminResult = document.getElementById('admin-result')
const resetPreviewBtn = document.getElementById('reset-preview')
const previewTransitionsEl = document.getElementById('preview-transitions')
const graphContainer = document.getElementById('graph-container')

const strangler = new AdminStrangler()
let currentSchema: StateMachineDefinition | null = null
let iterator: SchemaIterator | null = null
let nodeContexts: Map<string, GraphNodeContext> = new Map()

const showMessage = (text: string): void => {
  if (adminResult) adminResult.textContent = text
}

const renderGraph = (): void => {
  if (!graphContainer || !previewTransitionsEl || !currentSchema || !iterator) return

  graphContainer.replaceChildren()
  previewTransitionsEl.replaceChildren()

  const activeState = iterator.current()
  const available = iterator.getAvailableTransitions()

  for (const tr of available) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = `${tr.event} → ${tr.target}`
    btn.style.marginLeft = '6px'
    btn.addEventListener('click', () => {
      iterator?.next(tr.event)
      renderGraph()
    })
    previewTransitionsEl.append(btn)
  }

  for (const ctx of nodeContexts.values()) {
    ctx.reset()
  }

  for (const tr of available) {
    nodeContexts.get(tr.target)?.markReachable()
  }

  if (activeState) {
    nodeContexts.get(activeState.id)?.activate()
  }

  for (const ctx of nodeContexts.values()) {
    graphContainer.append(ctx.renderCard())
  }
}

const applySchemaToUI = (definition: StateMachineDefinition, version?: number): void => {
  currentSchema = definition
  iterator = new SchemaIterator(definition)

  // Создаём контексты карточек один раз для новой схемы
  nodeContexts = new Map()
  for (const st of definition.states) {
    nodeContexts.set(st.id, new GraphNodeContext(st))
  }

  if (schemaEditor) {
    schemaEditor.value = JSON.stringify(definition, null, 2)
  }
  if (version !== undefined && versionEl) {
    versionEl.textContent = String(version)
  }
  if (machineIdEl) {
    machineIdEl.textContent = definition.id
  }

  renderGraph()
}

const handleLoadLatest = async (): Promise<void> => {
  try {
    const published = await strangler.getLatestPublished()
    applySchemaToUI(published.definition, published.version)
    showMessage(`Загружена схема v${published.version}`)
  } catch (err: any) {
    showMessage(err.message || 'Ошибка загрузки схемы с сервера')
  }
}

schemaFileInput?.addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const parsed: StateMachineDefinition = JSON.parse(ev.target?.result as string)
      applySchemaToUI(parsed)
      showMessage(`Файл "${file.name}" загружен в предпросмотр`)
    } catch {
      showMessage('Ошибка: некорректный JSON-файл')
    }
  }
  reader.readAsText(file)
})

cloneStateBtn?.addEventListener('click', () => {
  if (!currentSchema || !iterator) return
  const activeState = iterator.current()
  if (!activeState) return

  const proto = new SchemaProtoType(currentSchema)
  const clonedSchema = proto.clone()
  const clonedNode = proto.cloneState(activeState.id)

  if (clonedNode) {
    clonedSchema.states.push(clonedNode)
    for (const st of clonedSchema.states) {
      if (st.id === activeState.id) {
        st.transitions.push({
          event: `to${clonedNode.id}`,
          target: clonedNode.id,
        })
      }
    }

    applySchemaToUI(clonedSchema)
    showMessage(`Паттерн Прототип: склонировано состояние "${clonedNode.id}"`)
  }
})

publishSchemaBtn?.addEventListener('click', async () => {
  if (!schemaEditor) return
  try {
    const parsed: StateMachineDefinition = JSON.parse(schemaEditor.value)
    const meta = await strangler.publishSchema(parsed)
    applySchemaToUI(parsed, meta.version)
    showMessage(`Успешно опубликовано! Новая версия: v${meta.version}`)
  } catch (err: any) {
    showMessage(err.message || 'Ошибка при публикации схемы')
  }
})

useRealApiCheckbox?.addEventListener('change', (e) => {
  strangler.setUseRealApi((e.target as HTMLInputElement).checked)
  handleLoadLatest()
})

loadLatestBtn?.addEventListener('click', handleLoadLatest)

resetPreviewBtn?.addEventListener('click', () => {
  iterator?.reset()
  renderGraph()
})

handleLoadLatest()
~~~

### `frontend/src/admin/patterns/iterator.ts`

~~~ts
import type { StateMachineDefinition, StateDefinition, TransitionDefinition } from '../../types'

export class SchemaIterator {
  private schema: StateMachineDefinition
  private currentStateId: string

  constructor(schema: StateMachineDefinition) {
    this.schema = schema
    this.currentStateId = schema.initialState
  }

  public current(): StateDefinition | undefined {
    for (const state of this.schema.states) {
      if (state.id === this.currentStateId) {
        return state
      }
    }
    return undefined
  }

  public getAvailableTransitions(): TransitionDefinition[] {
    const state = this.current()
    if (!state) return []
    return state.transitions
  }

  public next(event: string): StateDefinition | undefined {
    const transitions = this.getAvailableTransitions()
    for (const tr of transitions) {
      if (tr.event === event) {
        this.currentStateId = tr.target
        return this.current()
      }
    }
    return undefined
  }

  public reset(): void {
    this.currentStateId = this.schema.initialState
  }
}
~~~

### `frontend/src/admin/patterns/prototype.ts`

~~~ts
import type { StateMachineDefinition, StateDefinition, TransitionDefinition } from '../../types'

export class SchemaProtoType {
  private schema: StateMachineDefinition

  constructor(schema: StateMachineDefinition) {
    this.schema = schema
  }

  public clone(): StateMachineDefinition {
    const copiedStates: StateDefinition[] = []

    for (const st of this.schema.states) {
      const copiedTransitions: TransitionDefinition[] = []
      for (const t of st.transitions) {
        copiedTransitions.push({ event: t.event, target: t.target })
      }
      copiedStates.push({ id: st.id, transitions: copiedTransitions })
    }

    return {
      id: this.schema.id,
      initialState: this.schema.initialState,
      states: copiedStates,
    }
  }

  public cloneState(stateId: string): StateDefinition | null {
    for (const st of this.schema.states) {
      if (st.id === stateId) {
        const copiedTransitions: TransitionDefinition[] = []
        for (const t of st.transitions) {
          copiedTransitions.push({ event: t.event, target: t.target })
        }
        const suffix = this.schema.states.length + 1
        return {
          id: `${st.id}Copy${suffix}`,
          transitions: copiedTransitions,
        }
      }
    }
    return null
  }
}
~~~

### `frontend/src/admin/patterns/state.ts`

~~~ts
import type { NodeVisualState, StateDefinition } from '../../types'

export class InactiveNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#ffffff'
  }
  public getLabel(): string {
    return 'Ожидание'
  }
  public activate(ctx: GraphNodeContext): void {
    ctx.setState(new ActiveNodeState())
  }
  public markReachable(ctx: GraphNodeContext): void {
    ctx.setState(new ReachableNodeState())
  }
  public reset(): void {}
}

export class ReachableNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#dbeafe'
  }
  public getLabel(): string {
    return 'Доступно'
  }
  public activate(ctx: GraphNodeContext): void {
    ctx.setState(new ActiveNodeState())
  }
  public markReachable(): void {}
  public reset(ctx: GraphNodeContext): void {
    ctx.setState(new InactiveNodeState())
  }
}

export class ActiveNodeState implements NodeVisualState<GraphNodeContext> {
  public getBackgroundColor(): string {
    return '#dcfce7'
  }
  public getLabel(): string {
    return 'Активно'
  }
  public activate(): void {}
  public markReachable(ctx: GraphNodeContext): void {
    ctx.setState(new ReachableNodeState())
  }
  public reset(ctx: GraphNodeContext): void {
    ctx.setState(new InactiveNodeState())
  }
}

export class GraphNodeContext {
  public readonly definition: StateDefinition
  private visualState: NodeVisualState<GraphNodeContext> = new InactiveNodeState()

  constructor(definition: StateDefinition) {
    this.definition = definition
  }

  public setState(state: NodeVisualState<GraphNodeContext>): void {
    this.visualState = state
  }

  public activate(): void {
    this.visualState.activate(this)
  }

  public markReachable(): void {
    this.visualState.markReachable(this)
  }

  public reset(): void {
    this.visualState.reset(this)
  }

  public renderCard(): HTMLDivElement {
    const card = document.createElement('div')
    card.style.padding = '10px'
    card.style.margin = '6px 0'
    card.style.borderRadius = '6px'
    card.style.border = '1px solid #cbd5e1'
    card.style.color = '#0f172a'
    card.style.background = this.visualState.getBackgroundColor()

    const transitionsText =
      this.definition.transitions.map((t) => `${t.event} → ${t.target}`).join(', ') || 'нет переходов'

    card.innerHTML = `<strong>${this.definition.id}</strong> [${this.visualState.getLabel()}] — Переходы: ${transitionsText}`
    return card
  }
}
~~~

### `frontend/src/admin/patterns/strangler.ts`

~~~ts
import { API_BASE_URL } from '../../api'
import type { StateMachineDefinition, SchemaMetadata, PublishedSchema, ApiError } from '../../types'

const FallSchema: StateMachineDefinition = {
    id: 'demo-machine', 
    initialState: 'start', 
    states: [
        {
            id: 'start', 
                transitions: [
                    { 
                        event: 'begin', 
                            target: 'process'
                    }
                ]
        },
            { 
                id: 'process', 
                    transitions: [
                        {
                            event: 'finish', 
                                target: 'end'
                        }
                    ]
            },
                { 
                    id: 'end', 
                        transitions: [] 
                },
    ],
}

export class AdminStrangler {
    private useRealApi: boolean = true;

    public setUseRealApi(val: boolean): void {
        this.useRealApi = val;
    }

    public isRealApi(): boolean {
        return this.useRealApi;
    }

    public async getLatestPublished(): Promise<PublishedSchema> {
        if (!this.useRealApi) {
            return { version: 0, uploadedAt: new Date().toISOString(), definition: FallSchema }
        }

        const metaRes = await fetch(`${API_BASE_URL}/admin/schemas/latest`);
        if (!metaRes.ok) {
            throw new Error('Ошибка загрузки метаданных')
        }

        const meta: SchemaMetadata = await metaRes.json();

        const schemaRes = await fetch(`${API_BASE_URL}/admin/schemas/${meta.version}`);
        return schemaRes.json();
    }


  public async publishSchema(definition: StateMachineDefinition): Promise<SchemaMetadata> {
        if (!this.useRealApi) {
            return {
                version: 1,
                    machineId: definition.id,
                        uploadedAt: new Date().toISOString(),
                            message: 'Опубликовано локально (Mock)',
            }
        }

        const res = await fetch(`${API_BASE_URL}/admin/schemas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(definition),
        });

        if (!res.ok) {
            const err: ApiError = await res.json();
            throw new Error(`${err.status}: ${err.message}`);
        }

            return res.json();
  }
}
~~~

### `frontend/vite.config.ts`

~~~ts
import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        admin: 'admin.html',
      },
    },
  },
})
~~~

### `frontend/tsconfig.json`

~~~json
{
  "compilerOptions": {
    "strict": true,
    "target": "es2023",
    "module": "esnext",
    "lib": ["ES2023", "DOM"],
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
~~~

### `frontend/package.json`

~~~json
{
  "name": "frontend",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "typescript": "~7.0.2",
    "vite": "^8.4.0"
  }
}
~~~

### `frontend/.gitignore`

~~~gitignore
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
~~~

## 5. Взаимодействие Frontend и Backend

Базовый адрес обоих клиентов по умолчанию — `http://localhost:8080/api`. У админки `API_BASE_URL` читается из `VITE_API_BASE_URL` в `frontend/src/api.ts:1–2`. Пользовательская страница всегда берёт константу `API_URL` из `main.ts:12`. Ниже адреса записаны от origin Backend. В столбце Backend указаны номера строк Java-файлов из пакета проекта.

| Метод и адрес | Запрос | Успех и ошибки | Вызов во Frontend | Обработчик Backend |
| --- | --- | --- | --- | --- |
| `POST /api/sessions` | Без тела. | `200` со снимком сессии. | `main.ts:87–121`, `handleCreateSession`, `fetch` на 95–97. | `controller/StateMachineController.java:20–23`, `createSession()` → `service/StateMachineService.java:26–32`. |
| `GET /api/sessions/{sessionId}` | UUID существующей сессии в пути, без тела. | `200` со снимком, `404 NOT_FOUND` для неизвестного ID. | В интерфейсе вызова нет. Подходит для проверки ответа сервера на защите. | `controller/StateMachineController.java:25–28`, `getSession()` → `service/StateMachineService.java:34–36`. |
| `POST /api/sessions/{sessionId}/events` | ID в пути, `Content-Type: application/json`, `{"event":"begin"}`. | `200` с `status`, `message` и снимком в `machine`. `409 Illegal` при событии вне текущего состояния, `404 NOT_FOUND` для неизвестной сессии, `400 INVALID_REQUEST` при пустом или нечитаемом запросе. | `main.ts:124–189`, `handleSendEvent`, `fetch` на 148–159. | `controller/StateMachineController.java:30–39`, `sendEvent()` → `service/StateMachineService.java:38–40` → `runtime/StateMachineInstance.java:37–53`. |
| `POST /api/sessions/{sessionId}/reload` | ID в пути, без тела. | `200` со снимком на последней схеме, прежний `sessionId`. `404 NOT_FOUND` для неизвестного ID. | `main.ts:192–238`, `handleReload`, `fetch` на 205–210. | `controller/StateMachineController.java:41–44`, `reload()` → `service/StateMachineService.java:42–48`. |
| `POST /api/admin/schemas` | `Content-Type: application/json`. Тело — сам объект схемы `{id,initialState,states}` из раздела 7. | `200` с метаданными, `message` равно `Schema uploaded successfully`. `400 INVALID_SCHEMA` для разобранного маршрутом, но невалидного документа, `400 INVALID_REQUEST` для отсутствующего тела, `415 UNSUPPORTED_MEDIA_TYPE` при неподдерживаемом типе содержимого. | `admin.ts:142–152` → `strangler.ts:61–83`, `publishSchema()`, `fetch` на 71–75. В mock HTTP отсутствует. | `controller/AdminController.java:19–22`, `upload()` → `service/SchemaService.java:42–52` → `repository/SchemaRepository.java:19–25`. |
| `GET /api/admin/schemas/latest` | Без тела. | `200` с метаданными, `message` равно `Latest schema`. При штатном старте версия уже опубликована инициализатором. | `admin.ts:90–98` → первый `fetch` в `strangler.ts:49–54`, `getLatestPublished()`. | `controller/AdminController.java:24–27,34–40`, `latest()` → `service/SchemaService.java:54–56`. |
| `GET /api/admin/schemas/{version}` | Числовой номер версии в пути, без тела. | `200` с `version`, `uploadedAt` и полным `definition`. `404 NOT_FOUND` для неизвестной версии, `400 INVALID_REQUEST` для значения, которое нельзя преобразовать в `long`. | Второй `fetch` в `strangler.ts:56–57`. Номер из первого HTTP-ответа, отдельного выбора старой версии в UI нет. | `controller/AdminController.java:29–32`, `getVersion()` → `service/SchemaService.java:58–60` → `repository/SchemaRepository.java:36–42`. |

### Формы ответов

**Снимок сессии**, например после `POST /api/sessions` при чистом запуске.

~~~json
{
  "sessionId": "123e4567-e89b-12d3-a456-426614174000",
  "machineId": "demo-machine",
  "schemaVersion": 1,
  "currentState": "start",
  "availableEvents": ["begin"]
}
~~~

**Успех события `begin`.** Снимок вложен в `machine`, поэтому отдельный GET для отображения результата не требуется.

~~~json
{
  "status": "SUCCESS",
  "message": "Event processed",
  "machine": {
    "sessionId": "123e4567-e89b-12d3-a456-426614174000",
    "machineId": "demo-machine",
    "schemaVersion": 1,
    "currentState": "process",
    "availableEvents": ["finish", "cancel"]
  }
}
~~~

**HTTP 409 после повторного `begin`**. `IllegalEventException` сохраняет информацию о текущем состоянии на момент отклонения, обработчик помещает её в корень JSON.

~~~json
{
  "status": "Illegal",
  "message": "Event 'begin' is not available in state 'process'",
  "event": "begin",
  "currentState": "process",
  "availableEvents": ["finish", "cancel"]
}
~~~

**Метаданные опубликованной схемы**. Публикация возвращает тот же набор полей, меняется сообщение. `uploadedAt` — строка UTC ISO 8601, значение сохраняется в момент публикации.

~~~json
{
  "version": 2,
  "machineId": "demo-machine-v2",
  "uploadedAt": "2026-12-09T01:00:00Z",
  "message": "Latest schema"
}
~~~

**Определение по номеру**. `definition` имеет ту же форму, что тело POST. Ниже отдельный корректный пример для схемы с одним состоянием.

~~~json
{
  "version": 3,
  "uploadedAt": "2026-12-09T01:05:00Z",
  "definition": {
    "id": "single-state",
    "initialState": "idle",
    "states": [
      {"id": "idle", "transitions": []}
    ]
  }
}
~~~

Типовые прикладные ошибки имеют вид `{"status":"NOT_FOUND","message":"..."}`, где сообщение зависит от запроса. Для JSON-запросов с другой страницы браузер может сначала выполнить preflight `OPTIONS`. Это механизм CORS, запрос обрабатывает Spring MVC по настройкам `ApiCorsConfiguration`. У отклонения CORS и некоторых ответов контейнера формат отличается, а JS может получить исключение Fetch вместо JSON. Сериализация DTO подтверждается в [StateMachineSnapshot.java](src/main/java/com/example/statemachine/model/StateMachineSnapshot.java#L5), [EventResponse.java](src/main/java/com/example/statemachine/model/EventResponse.java#L3), [SchemaUploadResponse.java](src/main/java/com/example/statemachine/model/SchemaUploadResponse.java#L5), [SchemaVersion.java](src/main/java/com/example/statemachine/model/SchemaVersion.java#L9) и [GlobalExceptionHandler.java, строки 24–89](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java#L24).

## 6. Архитектура и паттерны проектирования

### Исполнение и конфигурация

- **Сессии.** `StateMachineController` принимает запросы. `StateMachineService` создаёт UUID и выбирает прототип для создания или перезагрузки. `InstanceRepository.Session` хранит текущий объект, через него проходят чтение, событие и замена экземпляра. `StateMachineInstance.sendEvent()` ищет совпадение среди исходящих переходов текущего узла. Совпадение меняет `currentState` на `target`. При отсутствии совпадения исключение выбрасывается до присваивания. [StateMachineService.java, 26–48](src/main/java/com/example/statemachine/service/StateMachineService.java#L26), [InstanceRepository.java, 29–48](src/main/java/com/example/statemachine/repository/InstanceRepository.java#L29), [StateMachineInstance.java, 37–69](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java#L37)
- **Схемы.** `AdminController` передаёт тело в `SchemaService`. Отдельный Jackson-ридер отклоняет неизвестные свойства, повторяющиеся JSON-ключи, лишние токены и преобразование чисел или логических значений в строки. `SchemaValidator` проверяет обязательные текстовые поля, уникальность состояний и событий в каждом состоянии, наличие начального и целевых узлов. Возможны циклы, самопереходы, недостижимые и терминальные узлы. Только затем `SchemaRepository` публикует версию. [SchemaService.java, 24–51](src/main/java/com/example/statemachine/service/SchemaService.java#L24), [SchemaValidator.java, 15–67](src/main/java/com/example/statemachine/service/SchemaValidator.java#L15)
- **Связь типов.** `StateMachineDefinition` описывает целую машину, `StateDefinition` — узел, `TransitionDefinition` — пару «событие, цель». DTO снимка сообщает только состояние конкретной сессии и её доступные события. При просмотре схемы `SchemaVersion` сериализует номер и определение из прототипа, скрывая сам прототип. [StateMachineDefinition.java, 5–12](src/main/java/com/example/statemachine/model/StateMachineDefinition.java#L5), [SchemaVersion.java, 9–21](src/main/java/com/example/statemachine/model/SchemaVersion.java#L9)

### GoF в коде приложения

На защите можно обосновать **State, Prototype и Facade**. **Iterator** стоит показать дополнительно и точно описать как адаптацию для перемещения по графу.

**State («Состояние»), поведенческий.** В админке `GraphNodeContext` держит текущее визуальное состояние в `visualState`. `NodeVisualState<GraphNodeContext>` задаёт общий контракт для `InactiveNodeState`, `ReachableNodeState` и `ActiveNodeState`. Контекст делегирует операции, а конкретные состояния определяют их результат и при необходимости заменяют себя через `ctx.setState(...)`. Например, `InactiveNodeState.markReachable()` меняет состояние, а повторный вызов в `ReachableNodeState` ничего не делает. `renderCard()` запрашивает у текущего объекта цвет и подпись. Это классическая структура «контекст, интерфейс, конкретные состояния». Внешний цикл `renderGraph()` определяет, к какой карточке применить операцию. [types.ts, 9–15](frontend/src/types.ts#L9), [state.ts, 3–89](frontend/src/admin/patterns/state.ts#L3), [admin.ts, 50–64](frontend/src/admin/admin.ts#L50)

~~~ts
// state.ts, строки 63–72
public activate(): void {
  this.visualState.activate(this)
}

public markReachable(): void {
  this.visualState.markReachable(this)
}

public reset(): void {
  this.visualState.reset(this)
}
~~~

GoF State относится здесь к карточкам. Серверный автомат использует таблицу переходов из JSON, а `StateDefinition` хранит данные. `StateMachineInstance` сам выбирает переход по текущему идентификатору, поэтому наличие автомата само по себе не доказывает применение GoF State на сервере.

**Prototype («Прототип»), порождающий.** На сервере публикация создаёт и сохраняет `StateMachinePrototype` с номером и неизменяемым определением. Сервис клонирует ранее сконфигурированный объект, затем `createInstance()` строит исполняемый объект с отдельным `currentState`. `clone()` реализован через конструктор, разделяет неизменяемое определение и заново строит индекс. Клонируется опубликованный шаблон, а не изменяющееся состояние существующей сессии. В админке `SchemaProtoType.clone()` копирует массивы и объекты состояний и переходов, `cloneState()` — выбранный узел. `clone()` возвращает структурный объект схемы, поэтому фронтенд использует облегчённую вариацию, без иерархии самоклонирующихся объектов. [SchemaRepository.java, 19–25](src/main/java/com/example/statemachine/repository/SchemaRepository.java#L19), [StateMachinePrototype.java, 21–48](src/main/java/com/example/statemachine/prototype/StateMachinePrototype.java#L21), [prototype.ts, 10–43](frontend/src/admin/patterns/prototype.ts#L10), [admin.ts, 117–140](frontend/src/admin/admin.ts#L117)

~~~java
// StateMachineService.java, строки 46–49
private StateMachineInstance createFromLatestSchema(String sessionId) {
    StateMachinePrototype prototype = schemaRepository.getLatest().prototype().clone();
    return prototype.createInstance(sessionId);
}
~~~

**Facade («Фасад»), структурный.** Админка вызывает `AdminStrangler.getLatestPublished()` и `publishSchema()`. Первый метод скрывает выбор источника данных и последовательность «метаданные → определение по номеру» за одной операцией. Второй скрывает детали JSON и HTTP от обработчика кнопки. Это компактный фасад к административному REST API и источник mock-данных. На сервере `StateMachineService` выполняет похожую фасадную роль для контроллера сессий, который пользуется четырьмя сценариями и не работает с репозиториями напрямую. Это два проявления одной идеи, при подсчёте паттернов Facade учитывается один раз. [admin.ts, 90–94 и 142–148](frontend/src/admin/admin.ts#L90), [strangler.ts, 44–83](frontend/src/admin/patterns/strangler.ts#L44), [StateMachineController.java, 20–44](src/main/java/com/example/statemachine/controller/StateMachineController.java#L20), [StateMachineService.java, 26–49](src/main/java/com/example/statemachine/service/StateMachineService.java#L26)

~~~ts
// strangler.ts, строки 54–57
const meta: SchemaMetadata = await metaRes.json();

const schemaRes = await fetch(`${API_BASE_URL}/admin/schemas/${meta.version}`);
return schemaRes.json();
~~~

**Iterator («Итератор»), адаптация поведенческого паттерна.** `SchemaIterator` держит схему и позицию `currentStateId`, предоставляет `current()`, `getAvailableTransitions()`, `next(event)` и `reset()`. Код кнопки не ищет и не изменяет текущий узел сам. Порядок задаётся выбранными событиями, возможны циклы и повторные посещения. Нет обязательного полного обхода, `hasNext()` или протокола `Symbol.iterator`. Отсутствие JS-протокола само по себе допустимо для GoF, однако направленное событием перемещение здесь ближе к курсору по графу, чем к классическому итератору с заданным порядком обхода агрегата. [iterator.ts, 3–40](frontend/src/admin/patterns/iterator.ts#L3), [admin.ts, 35–47 и 161–164](frontend/src/admin/admin.ts#L35)

~~~ts
// iterator.ts, строки 27–36
public next(event: string): StateDefinition | undefined {
  const transitions = this.getAvailableTransitions()
  for (const tr of transitions) {
    if (tr.event === event) {
      this.currentStateId = tr.target
      return this.current()
    }
  }
  return undefined
}
~~~

**Паттерны через платформу.** `GlobalExceptionHandler` переопределяет `handleExceptionInternal()` у `ResponseEntityExceptionHandler` Spring MVC и возвращает проектный JSON. Это использование Template Method фреймворка. `addEventListener()` подписывает обработчики на события DOM и использует механизм Observer браузера. `Repository`, `Service Layer`, DTO и внедрение зависимостей относятся к другим архитектурным приёмам. Наличие `createInstance()` само по себе не даёт GoF Factory Method, где создание переопределяется подклассами. [GlobalExceptionHandler.java, 21–22 и 65–90](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java#L65), [main.ts, 241–243](frontend/src/main.ts#L241)

### Strangler («Душитель»)

`AdminStrangler` расположен между админкой и источником данных. `useRealApi` по умолчанию `true`, галочка вызывает `setUseRealApi()` и заново загружает схему. Реальный режим вызывает Backend. Mock при чтении выдаёт константу `FallSchema` с версией `0`, а при публикации возвращает имитацию успеха с версией `1`. Mock-публикация не сохраняет схему даже для следующего mock-чтения, и пользовательский Frontend продолжает использовать реальный сервер. Константа mock описывает `begin` и `finish`, тогда как серверная схема по умолчанию также включает `cancel`. Автоматического переключения при сетевом сбое нет. Это учебная демонстрация общей точки для переключения источников. Классический Strangler Fig предполагает постепенный перевод отдельных функций или маршрутов реальной legacy-системы с возможностью её вывода из эксплуатации. В данном проекте нет такого поэтапного переноса, а сам паттерн миграции не входит в GoF. [strangler.ts, 4–31 и 33–83](frontend/src/admin/patterns/strangler.ts#L33), [admin.ts, 154–157](frontend/src/admin/admin.ts#L154)

### Версионирование и независимость сессий

1. **Запуск и публикация.** `DefaultSchemaInitializer.run()` читает `default-machine.json` и передаёт его в тот же сервис, что обслуживает публикацию. `SchemaRepository.publish()` синхронно назначает `1` или `latest.version() + 1`, сохраняет прототип и `Instant.now()` по номеру, затем обновляет `volatile latest`. Шкала общая для процесса, даже при смене ID машины или повторной публикации одинакового JSON. Ошибка до `publish()` номер не расходует. [DefaultSchemaInitializer.java, 19–24](src/main/java/com/example/statemachine/config/DefaultSchemaInitializer.java#L19), [SchemaRepository.java, 16–32](src/main/java/com/example/statemachine/repository/SchemaRepository.java#L16)
2. **Привязка.** При создании сессия получает номер версии и индекс узлов из выбранного прототипа, а её собственный `currentState` начинается с `initialState`. Структура определения защищена неизменяемыми записями, `List.copyOf` и `toUnmodifiableMap`. В обработке события нет чтения `latest`. Публикация добавляет запись в репозиторий схем, без прохода по карте открытых сессий. [StateMachinePrototype.java, 17–48](src/main/java/com/example/statemachine/prototype/StateMachinePrototype.java#L17), [StateMachineInstance.java, 13–31 и 37–53](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java#L13), [StateDefinition.java, 5–11](src/main/java/com/example/statemachine/model/StateDefinition.java#L5)
3. **Перезагрузка.** `StateMachineService.reload()` находит существующую запись и передаёт `replace()` функцию создания экземпляра с тем же ID, но на актуальной схеме. Функция выполняется внутри монитора записи `Session`. Событие, чтение и замена одной сессии сериализуются на этом мониторе. У другой записи свой монитор. Даже при прежнем номере схемы reload начинает с `initialState`. [StateMachineService.java, 42–49](src/main/java/com/example/statemachine/service/StateMachineService.java#L42), [InstanceRepository.java, 21–48](src/main/java/com/example/statemachine/repository/InstanceRepository.java#L21)
4. **Жизненный цикл.** Репозитории живут в процессе Java. При перезапуске теряются сессии и загруженные версии. Снова публикуется встроенная схема под номером `1`. Кнопка reload обновляет конкретную серверную сессию в работающем процессе. Обновление HTML-страницы затрагивает локальный снимок вкладки.

## 7. Демонстрация проекта на защите

### Подготовка

В первом терминале из корня проекта запустите Backend командой `mvn spring-boot:run`. Во втором из каталога `frontend/` выполните `npm ci`, затем `npm run dev`. Откройте обе страницы через `http://localhost:5173`. Для проверки именно сборки можно запустить `npm run build` и `npm run preview` вместо `npm run dev`. Vite в обоих режимах использует строго порт `5173`. Для номеров `1` и `2` в сценарии начните с нового процесса Backend. Он сам публикует схему A. Если после запуска уже были публикации, начальный номер сценария берите из `GET /api/admin/schemas/latest`, а следующая схема получит очередной номер.

Откройте в отдельных вкладках **A** и **B** страницу `http://localhost:5173/`, а в третьей — `http://localhost:5173/admin.html`. Держите их открытыми. В админке галочка **Real Backend API** должна быть включена. При желании откройте вкладку Network в инструментах разработчика для демонстрации кодов `200` и `409`.

### Последовательность и ожидаемый результат

| Шаг | Что сделать | Что показать комиссии |
| --- | --- | --- |
| 1. Создать старую сессию | Во вкладке **A** нажать «Создать сессию». Записать её UUID как `ID_A`. | Версия `1`, машина `demo-machine`, состояние `start`, событие `begin`. Админка в этот момент показывает версию `1`. |
| 2. Выполнить допустимый переход | В **A** ввести `begin` и нажать «Отправить». | `200`, `Event processed`, состояние `process`, доступны `finish` и `cancel`. UUID и версия прежние. |
| 3. Выполнить недопустимый переход | В **A** снова отправить `begin`. | `409`, текст `Illegal: Event 'begin' is not available in state 'process'`. Состояние остаётся `process`, список `finish` и `cancel` сохраняется. В Network можно показать те же значения в теле ошибки. |
| 4. Опубликовать схему B | В админке выбрать файл со схемой B через файловый ввод либо вставить JSON B в редактор. Нажать «Опубликовать на Backend» один раз. | `200`, сообщение «Успешно опубликовано! Новая версия: v2», поле версии `2`, машина `demo-machine-v2`. Для файла локальный предпросмотр появится уже до публикации. |
| 5. Доказать, что A работает по старой схеме | В ранее открытой вкладке **A** отправить `cancel`. | `200`, состояние `start`, снова доступно `begin`, версия `1` и прежний `ID_A`. В схеме B события `cancel` нет. Это подтверждает исполнение старой схемы, а не только сохранение цифры на экране. |
| 6. Создать новую сессию | Во вкладке **B** впервые нажать «Создать сессию». | Новый `ID_B`, версия `2`, машина `demo-machine-v2`, состояние `review`, доступны `approve` и `revise`. |
| 7. Перезагрузить старую сессию | Вернуться в **A** и нажать именно кнопку «Перезагрузить» в приложении. | `200`, `ID_A` сохранён, изменились версия на `2`, машина на `demo-machine-v2` и состояние на `review`. Вкладка B продолжает показывать собственный `ID_B`. |
| 8. Показать визуализацию | В админке нажать «Обновить с сервера». Нажать `revise → draft`, `resubmit → review`, затем `approve → done` и «Сброс в начало». | В начале `review` зелёный, `draft` и `done` голубые. После `revise` активен `draft`, `review` голубой, `done` белый. В `done` кнопок переходов нет. Сброс возвращает `review`. Нажатия изменяют только предпросмотр. |
| 9. Дополнительно показать GoF | После сброса нажать «Клонировать текущее (Прототип)». | Появятся `reviewCopy4` и кнопка `toreviewCopy4 → reviewCopy4`. Если не нажимать публикацию, последняя схема сервера по-прежнему `v2`. При демонстрации Strangler отдельно снять галочку, увидеть mock `v0`, затем вернуть её и увидеть `v2`. |

Независимая проверка после шага 5 через PowerShell. Подставьте на место строки `ID_ИЗ_ВКЛАДКИ_A` фактический UUID.

~~~powershell
$defenseSessionId = 'ID_ИЗ_ВКЛАДКИ_A'
curl.exe -sS "http://localhost:8080/api/sessions/$defenseSessionId"
curl.exe -sS http://localhost:8080/api/admin/schemas/latest
curl.exe -sS http://localhost:8080/api/admin/schemas/1
curl.exe -sS http://localhost:8080/api/admin/schemas/2
~~~

### Схема A — версия 1 после чистого запуска

Это встроенная схема из `src/main/resources/default-machine.json`. Повторно публиковать её для сценария с версиями 1 и 2 не требуется. Её можно сохранить как отдельный демонстрационный JSON, если нужно показать исходное описание.

~~~json
{
  "id": "demo-machine",
  "initialState": "start",
  "states": [
    {
      "id": "start",
      "transitions": [
        {
          "event": "begin",
          "target": "process"
        }
      ]
    },
    {
      "id": "process",
      "transitions": [
        {
          "event": "finish",
          "target": "end"
        },
        {
          "event": "cancel",
          "target": "start"
        }
      ]
    },
    {
      "id": "end",
      "transitions": []
    }
  ]
}
~~~

### Схема B — версия 2 после публикации

Сохраните блок как `demo-v2.json` или вставьте его в редактор админки. У схемы собственные ID машины, начальное состояние и набор событий. Эти различия позволяют проверить реальную привязку сессии.

~~~json
{
  "id": "demo-machine-v2",
  "initialState": "review",
  "states": [
    {
      "id": "review",
      "transitions": [
        {"event": "approve", "target": "done"},
        {"event": "revise", "target": "draft"}
      ]
    },
    {
      "id": "draft",
      "transitions": [
        {"event": "resubmit", "target": "review"}
      ]
    },
    {
      "id": "done",
      "transitions": []
    }
  ]
}
~~~

## 8. Возможные проблемы и проверка

Статусы ниже относятся к требованиям из запроса и сценария защиты. Если у кафедры есть отдельный критерий в виде настоящей диаграммы с рёбрами или строго канонического итератора, эти пункты следует сверить с формулировкой критерия.

| Требование | Фактический результат |
| --- | --- |
| Backend исполняет автомат из загружаемой схемы | Выполнено. Проверены допустимый переход, `409 Illegal`, чтение состояния и валидация схемы. |
| Пользователь может создать сессию, увидеть состояние и события, отправить событие и перезагрузить сессию | Выполнено для открытой вкладки. Автоматическое восстановление после обновления страницы отсутствует. |
| Администратор может загрузить JSON, просмотреть, отредактировать и опубликовать новую версию | Выполнено для реального API. При ручном вводе граф обновляется после публикации, а при выборе файла — сразу. |
| Старые сессии сохраняют старую версию, новые получают последнюю, reload сохраняет ID | Выполнено, подтверждено автоматическими тестами и браузерной проверкой. |
| Визуализация и подсветка состояний и переходов | Выполнено для интерактивного предпросмотра в виде карточек и кнопок. Частично, если требуются геометрические рёбра с выделением, связка с конкретной пользовательской сессией или просмотр старой версии из админки. |
| Минимум три GoF | По структуре кода можно защитить `State`, `Prototype` и `Facade`. `Iterator` реализован как курсор по графу. Реализация классического `Strangler Fig` демонстрационная и в подсчёт GoF не входит. |
| Схемы и сессии доступны после рестарта | Хранятся только в памяти. Сценарий предусмотрен для одного работающего процесса. |

### Что может неожиданно проявиться на защите

| Ситуация | Последствие и связь с реализацией |
| --- | --- |
| Вкладку A обновили клавишей F5, перешли из неё в админку или создали в ней другую сессию. | `currentSession` потеряется или будет заменена. Без сохранённого UUID UI не вернёт исходную сессию. Для демонстрации держать A, B и админку отдельно. `main.ts:37,104–107`, `index.html:47`. |
| Сервер уже использовался, перезапущен во время показа или схема опубликована дважды. | Номера отличаются от 1 и 2 либо старые ID перестают существовать. Повторный валидный POST каждый раз увеличивает номер. Отдельная штатная кнопка для отзыва версии отсутствует. `SchemaRepository.java:16–32`, `InstanceRepository.java:15–26`. |
| Админка осталась в mock. | Локальная надпись об успехе не соответствует публикации на Backend. После mock-загрузки версия снова станет `0`, и у пользователя останется реальная версия сервера. `strangler.ts:44–47,61–69`. |
| Выбран другой origin или изменён только `VITE_API_BASE_URL`. | `127.0.0.1:5173` и порты, отличные от `5173`, не совпадают с разрешённым origin. Настройка Vite меняет API только у админки. Если порт занят, `strictPort` завершит запуск. `ApiCorsConfiguration.java:11–15`, `vite.config.ts:3–13`, `main.ts:12`, `api.ts:1–2`. |
| Имя события отличается регистром или содержит лишние пробелы. | Пользовательская форма передаёт исходную строку, сервер сравнивает её буквально. Непустой ввод может вернуть `Illegal`. Для обычного сетевого сбоя и JSON/HTML-ответа неправильной формы UI показывает общее сообщение из `catch`. `main.ts:50–55,138–164,182–187`, `StateMachineInstance.java:42–48`. |
| Та же сессия меняется параллельно через прямой API или другой потребитель с тем же ID. | Сервер сериализует действия одной сессии. Пользовательская страница при `409` не копирует актуальные поля из ошибки, и прежний UI-снимок может быть устаревшим. `main.ts:50–55,161–173`, `InstanceRepository.java:36–48`. |
| Загружен синтаксически корректный JSON с нарушенной структурой, либо возник сбой второго GET в админке. | `JSON.parse` и аннотация TS не валидируют структуру. `applySchemaToUI()` меняет `currentSchema` и `iterator` до обхода `definition.states`. Ошибка может оставить частично обновлённый предпросмотр. В `getLatestPublished()` код проверяет `metaRes.ok`, а для `schemaRes` сразу разбирает JSON. `admin.ts:67–95,100–115`, `strangler.ts:49–57`. |
| Изменили файл локально, редактировали textarea или клонировали узел без публикации. | Черновик и опубликованная схема могут визуально смешаться: ID машины и карточки меняются, номер может остаться серверным. При ручном вводе до публикации кнопка клонирования использует прежний `currentSchema`. Повторное «Обновить с сервера» заменяет локальный черновик. `admin.ts:67–98,117–148`. |
| Нажали несколько административных кнопок подряд или быстро переключали режим. | В админке нет аналога `requestInProgress`. Запросы публикации и загрузки способны завершаться в разном порядке, последний обработанный ответ перерисует UI. Для показа дождитесь сообщения перед следующим нажатием. `admin.ts:90–98,142–159`. |
| ID копии или имя добавляемого перехода уже присутствует в схеме. | Суффикс основан на числе узлов. Совпадение возможно с вручную заданным ID или событием. Дубликат ID ещё и перезапишет ключ карточки в `Map`. Backend отклонит публикацию из-за уникальности. `prototype.ts:28–39`, `admin.ts:72–75,126–135`, `SchemaValidator.java:26–34,52–55`. |
| Ненадёжный внешний файл или демонстрация вне локальной машины. | В `GraphNodeContext.renderCard()` ID, события и цели попадают в `innerHTML` без экранирования, а валидатор схем проверяет строки и ссылки, а не безопасность HTML. Административные маршруты также доступны без аутентификации. Для защиты используйте подготовленные JSON и локальные серверы. `state.ts:75–88`, `SchemaValidator.java:49–67`, `AdminController.java:9–30`. |

### Результаты сборки и тестирования от 9 декабря 2026 года

Проверки проводились на отдельной копии текущего проекта. Первая попытка в ограниченном окружении остановилась на недостающих зависимостях Maven и npm. После предоставления сетевого доступа и установки в отдельные кеши выполнены следующие проверки.

| Проверка | Результат |
| --- | --- |
| `mvn -B verify`. Java `21.0.10`, Maven `3.9.16`. | `BUILD SUCCESS`, собран исполняемый `target/state-machine-1.0.0.jar`. Maven Surefire выполнил **37 тестов**, ошибок выполнения, провалов и пропусков **0**. Mockito/Byte Buddy выдал предупреждение о динамическом подключении агента. |
| `StateMachineInstanceTest` | 3 теста. Допустимый переход, ошибка при недоступном событии, независимость экземпляров. |
| `SchemaValidatorTest` | 3 теста. Корректная схема, неизвестная цель перехода, дубликат ID. |
| `SchemaVersionIsolationTest` | 2 теста. Привязка старой сессии к прежней схеме и ожидание события при reload только в той же сессии. |
| `StateMachineApiTest` | 29 выполнений. HTTP-сценарий, контракт ошибок, CORS и 26 параметризованных невалидных схем без изменения последней версии. |
| `npm ci` и `npm run build`. Node `24.15.0`, npm `11.12.1`. | Выполнились с кодом `0`. `tsc` успешно проверил типы. Vite `8.4.0` собрал `dist/index.html`, `dist/admin.html` и их ресурсы. Штатного скрипта `npm test` в проекте нет. |
| Headless Chrome `158.0.8127.108`, Playwright, собранный Frontend через `vite preview`, сервер из JAR. | Подтверждены открытие обеих страниц, создание двух сессий, `200` и `409` для событий, загрузка файла схемы B, публикация `v2`, переход `cancel` в старой сессии, новая сессия на `v2`, reload с сохранением UUID, подсветка и сброс, клонирование, переключение mock/real и потеря локального снимка после обновления HTML при сохранённой записи на сервере. Обе схемы проверены через API по номеру. Ошибок страницы в этом прогоне не зарегистрировано. |

Автоматические проверки можно проследить в исходниках. [StateMachineInstanceTest.java, 36–71](src/test/java/com/example/statemachine/StateMachineInstanceTest.java#L36), [SchemaValidatorTest.java, 18–62](src/test/java/com/example/statemachine/SchemaValidatorTest.java#L18), [SchemaVersionIsolationTest.java, 25–62](src/test/java/com/example/statemachine/SchemaVersionIsolationTest.java#L25), [StateMachineApiTest.java, 54–239](src/test/java/com/example/statemachine/StateMachineApiTest.java#L54)
