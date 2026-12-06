# State Machine Backend

Документация для подключения Frontend на Vanilla TypeScript и Vite. Пользовательский REST API создаёт сессии, возвращает текущее состояние и доступные события, выполняет переходы и перезагружает сессию на последнюю схему. Административный API принимает и публикует схемы и отдаёт полное определение любой версии текущего запуска.

## Содержание

- [Технологии и локальный запуск](#технологии-и-локальный-запуск)
- [HTTP-контракт](#http-контракт)
- [Формат схемы и поведение машины](#формат-схемы-и-поведение-машины)
- [Готовность к подключению Frontend](#готовность-к-подключению-frontend)
- [Договорённости для Frontend](#договорённости-для-frontend)
- [Настройки CORS](#настройки-cors)
- [Проблемы и ограничения](#проблемы-и-ограничения)
- [Результаты проверки](#результаты-проверки)
- [Пользовательский сценарий](#пользовательский-сценарий)
- [Административный сценарий и граф](#административный-сценарий-и-граф)

## Технологии и локальный запуск

| Компонент | Версия и назначение |
| --- | --- |
| Проект | `com.example:state-machine:1.0.0` |
| Java | JDK **21** |
| Maven | **3.9+** по README. Maven Wrapper отсутствует |
| Spring Boot | **3.5.7**. В `pom.xml` объявлены `spring-boot-starter-web`, `spring-boot-starter-validation` и `spring-boot-maven-plugin` |
| Web и JSON | Spring MVC **6.2.12**, встроенный Tomcat **10.1.48**, Jackson **2.19.2** |
| Валидация | Jakarta Validation **3.0.2**, Hibernate Validator **8.0.3.Final**, собственный валидатор схемы |
| Тесты | `spring-boot-starter-test`, JUnit Jupiter **5.12.2** |

Maven разрешает зависимости по `pom.xml` и BOM Spring Boot. База данных и отдельные сервисы не нужны. IntelliJ IDEA указана в README как рекомендация. Swagger/OpenAPI в проекте отсутствует. [pom.xml](pom.xml) · [README.md](README.md) · [Spring Boot BOM 3.5.7](https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-dependencies/3.5.7)

1. Установите JDK 21 и Maven 3.9+. Настройте `JAVA_HOME` на JDK 21 и добавьте Maven в `PATH`.
2. Откройте терминал в корне проекта. Проверьте `java -version` и `mvn -version`. Maven должен использовать JDK 21.
3. Выполните `mvn spring-boot:run`. Maven загрузит зависимости при необходимости, а Backend будет доступен по адресу `http://localhost:8080`.
4. Проверьте запуск с помощью `curl.exe http://localhost:8080/api/admin/schemas/latest`. При чистом запуске ответ содержит `version: 1` для встроенной схемы.

Порт `8080` задан в конфигурации. Maven создаёт результаты сборки в `target/`. [application.properties](src/main/resources/application.properties) · [DefaultSchemaInitializer.run()](src/main/java/com/example/statemachine/config/DefaultSchemaInitializer.java)

## HTTP-контракт

У семи прикладных маршрутов нет query-параметров. `sessionId` и `version` передаются в пути. Номер версии разбирается как целое Java `long`. API не требует cookies, авторизации или пользовательских заголовков. Для JSON-тел отправляйте `Content-Type: application/json`. Заголовок `Accept: application/json` можно использовать во всех запросах, включая запросы без тела.

| Метод и путь | Назначение | Параметры, заголовки и тело | Успех | Ошибки |
| --- | --- | --- | --- | --- |
| `POST /api/sessions` | Создать сессию на последней схеме | Без параметров, обязательных заголовков и тела | `200`, [снимок A](#a-снимок-сессии) | `503 NOT_READY`, если схему ещё не опубликовали |
| `GET /api/sessions/{sessionId}` | Прочитать состояние, доступные события и версию | `sessionId` в пути. Без обязательных заголовков и тела | `200`, [снимок A](#a-снимок-сессии) | `404 NOT_FOUND` для неизвестной сессии |
| `POST /api/sessions/{sessionId}/events` | Выполнить переход по событию | `sessionId` в пути, `Content-Type: application/json`, тело `{"event":"begin"}` | `200`, [результат B](#b-результат-события) | `400 INVALID_REQUEST` при ошибке поля `event`, отсутствующем или нечитаемом теле. `415 UNSUPPORTED_MEDIA_TYPE` при неподдерживаемом типе тела. `404 NOT_FOUND` для неизвестной сессии. `409 Illegal` для недоступного события |
| `POST /api/sessions/{sessionId}/reload` | Заменить экземпляр существующей сессии экземпляром последней схемы | `sessionId` в пути. Без обязательных заголовков и тела | `200`, [снимок A](#a-снимок-сессии) | `404 NOT_FOUND` для неизвестной сессии. `503 NOT_READY`, если схему ещё не опубликовали |
| `POST /api/admin/schemas` | Проверить и сразу опубликовать схему | `Content-Type: application/json`. Тело — [полный JSON схемы](#формат-схемы-и-поведение-машины). При выборе файла отправляйте его JSON-содержимое | `200`, [метаданные C](#c-результат-публикации) | `400 INVALID_SCHEMA` при ошибке разбора или валидации схемы. `400 INVALID_REQUEST` при отсутствующем теле с JSON-типом. `415 UNSUPPORTED_MEDIA_TYPE` при неподдерживаемом `Content-Type` |
| `GET /api/admin/schemas/latest` | Прочитать метаданные последней публикации | Без параметров, обязательных заголовков и тела | `200`, [метаданные D](#d-последняя-публикация) | `503 NOT_READY`, если схему ещё не опубликовали |
| `GET /api/admin/schemas/{version}` | Получить полную схему конкретной публикации | `version` в пути. Без обязательных заголовков и тела | `200`, [определение E](#e-схема-по-версии) | `404 NOT_FOUND`, если целого номера нет в репозитории. `400 INVALID_REQUEST`, если сегмент пути не разбирается как целый номер |

При штатном старте встроенная схема заполняет репозиторий автоматически. `503 NOT_READY` предусмотрен на случай пустого репозитория. Реализация маршрутов и кодов ошибок находится в контроллерах и обработчике исключений. [StateMachineController.java](src/main/java/com/example/statemachine/controller/StateMachineController.java) · [AdminController.java](src/main/java/com/example/statemachine/controller/AdminController.java) · [GlobalExceptionHandler.java](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java)

### A. Снимок сессии

Пример после создания на чистом запуске. GET возвращает текущие значения, а `reload` — начальные значения схемы, на которую переключилась сессия. [StateMachineSnapshot.java](src/main/java/com/example/statemachine/model/StateMachineSnapshot.java)

```json
{
  "sessionId": "b63170b4-8148-443b-84fe-51d71762f7be",
  "machineId": "demo-machine",
  "schemaVersion": 1,
  "currentState": "start",
  "availableEvents": ["begin"]
}
```

### B. Результат события

Пример для `begin` из состояния `start`. Поле `machine` уже содержит снимок после перехода, поэтому для обновления экрана дополнительный GET не нужен. [EventResponse.java](src/main/java/com/example/statemachine/model/EventResponse.java)

```json
{
  "status": "SUCCESS",
  "message": "Event processed",
  "machine": {
    "sessionId": "b63170b4-8148-443b-84fe-51d71762f7be",
    "machineId": "demo-machine",
    "schemaVersion": 1,
    "currentState": "process",
    "availableEvents": ["finish", "cancel"]
  }
}
```

### C. Результат публикации

Первая загрузка через API после запуска получает версию `2`, потому что версия `1` уже присвоена встроенной схеме. [SchemaUploadResponse.java](src/main/java/com/example/statemachine/model/SchemaUploadResponse.java) · [AdminController.upload()](src/main/java/com/example/statemachine/controller/AdminController.java)

```json
{
  "version": 2,
  "machineId": "demo-machine",
  "uploadedAt": "2026-11-28T12:00:00Z",
  "message": "Schema uploaded successfully"
}
```

### D. Последняя публикация

`version` показывает последнюю опубликованную версию. Поле `uploadedAt` содержит сохранённое время публикации в UTC. POST и оба GET для одной версии возвращают одно и то же время. [AdminController.latest()](src/main/java/com/example/statemachine/controller/AdminController.java) · [SchemaRepository.publish()](src/main/java/com/example/statemachine/repository/SchemaRepository.java)

```json
{
  "version": 2,
  "machineId": "demo-machine",
  "uploadedAt": "2026-11-28T12:00:00Z",
  "message": "Latest schema"
}
```

### E. Схема по версии

Пример `GET /api/admin/schemas/2` после публикации схемы из раздела ниже. `definition` содержит те же поля, которые принимает загрузка схемы. Для состояний без переходов API возвращает пустой массив. Внутренний прототип через HTTP не сериализуется. [SchemaVersion.java](src/main/java/com/example/statemachine/model/SchemaVersion.java)

```json
{
  "version": 2,
  "uploadedAt": "2026-11-28T12:00:00Z",
  "definition": {
    "id": "demo-machine",
    "initialState": "start",
    "states": [
      {"id": "start", "transitions": [{"event": "begin", "target": "process"}]},
      {
        "id": "process",
        "transitions": [
          {"event": "finish", "target": "end"},
          {"event": "cancel", "target": "start"}
        ]
      },
      {"id": "end", "transitions": []}
    ]
  }
}
```

### Форматы ошибок

Если `finish` отправлен из `start`, Backend возвращает `409 Conflict`. Строка статуса пишется как `Illegal`. Актуальное состояние и список событий находятся на верхнем уровне. Отклонённое событие не меняет состояние. [GlobalExceptionHandler.handleIllegalEvent()](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java) · [StateMachineInstance.sendEvent()](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java)

```json
{
  "status": "Illegal",
  "message": "Event 'finish' is not available in state 'start'",
  "event": "finish",
  "currentState": "start",
  "availableEvents": ["begin"]
}
```

| HTTP | JSON | Когда возникает |
| --- | --- | --- |
| `400` | `{"status":"INVALID_REQUEST","message":"Event must not be blank"}` | Поле `event` отсутствует, равно `null`, пустое или пробельное |
| `400` | `{"status":"INVALID_REQUEST","message":"Request body is missing or invalid"}` | Обязательное тело отсутствует или Spring не смог разобрать тело события |
| `400` | `{"status":"INVALID_REQUEST","message":"Invalid value for 'version'"}` | Версия в пути не разбирается как целое число |
| `400` | `{"status":"INVALID_SCHEMA","message":"Target state 'missing' does not exist"}` | Валидатор отклонил схему и вернул первое нарушение. Ошибка разбора тела схемы даёт тот же статус с сообщением, начинающимся на `Invalid JSON: ` |
| `404` | `{"status":"NOT_FOUND","message":"Session not found: missing-session"}` | Сессию по этому ID не нашли при чтении, отправке корректно оформленного события или перезагрузке |
| `404` | `{"status":"NOT_FOUND","message":"Schema version not found: 999"}` | Запрошенная версия отсутствует в репозитории |
| `405` | `{"status":"METHOD_NOT_ALLOWED","message":"Method Not Allowed"}` | HTTP-метод не поддерживается маршрутом |
| `415` | `{"status":"UNSUPPORTED_MEDIA_TYPE","message":"Unsupported Media Type"}` | Неподдерживаемый тип запроса |
| `503` | `{"status":"NOT_READY","message":"No schema has been uploaded yet"}` | Операция запросила последнюю схему, пока репозиторий был пуст |

Ошибки прикладного API и обработанные ошибки MVC используют строковые поля `status` и `message`. У CORS-отказа, несовместимого `Accept` (`406`) и необработанных ошибок контейнера формат тела может отличаться. При работе с `fetch` сначала проверяйте `response.ok` и HTTP-статус. Для `409 Illegal` прочитайте поля верхнего уровня и обновите отображаемое состояние. Ошибка сети или блокировка CORS может оставить клиент без доступного HTTP-ответа. [GlobalExceptionHandler.java](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java)

## Формат схемы и поведение машины

Этот пример совпадает со встроенной стартовой схемой и подходит для загрузки через `POST /api/admin/schemas`. [default-machine.json](src/main/resources/default-machine.json)

```json
{
  "id": "demo-machine",
  "initialState": "start",
  "states": [
    {
      "id": "start",
      "transitions": [
        {"event": "begin", "target": "process"}
      ]
    },
    {
      "id": "process",
      "transitions": [
        {"event": "finish", "target": "end"},
        {"event": "cancel", "target": "start"}
      ]
    },
    {
      "id": "end",
      "transitions": []
    }
  ]
}
```

| Поле | Тип и ограничения |
| --- | --- |
| `id` | Непустая строка. Идентификатор машины, возвращается как `machineId` |
| `initialState` | Непустая строка. Ссылка на `states[].id` |
| `states` | Массив как минимум из одного состояния. Элементы `null` недопустимы |
| `states[].id` | Непустая строка, уникальная в схеме |
| `states[].transitions` | Массив переходов. Отсутствующее поле или `null` преобразуется в `[]`. Элементы `null` недопустимы |
| `states[].transitions[].event` | Непустая строка. Имя уникально в пределах исходного состояния |
| `states[].transitions[].target` | Непустая строка. Ссылка на `states[].id` |

Строки, состоящие только из пробельных символов, отклоняются. При поиске состояния или события учитываются регистр и пробелы. Циклы, переходы в то же состояние и недостижимые состояния разрешены. Для состояния без исходящих переходов список `availableEvents` пуст. Формат задают Java-модели и программный валидатор. [StateMachineDefinition.java](src/main/java/com/example/statemachine/model/StateMachineDefinition.java) · [StateDefinition.java](src/main/java/com/example/statemachine/model/StateDefinition.java) · [SchemaValidator.validate()](src/main/java/com/example/statemachine/service/SchemaValidator.java)

Загрузка принимает один JSON-документ. Неизвестные свойства, повторяющиеся ключи JSON и дополнительные данные после документа отклоняются на любом уровне схемы. Поля строкового типа требуют JSON-строки, поэтому числа и логические значения не преобразуются в идентификаторы. После разбора валидатор проверяет обязательные поля, уникальность состояний и событий, а также ссылки на начальное и целевые состояния. При ошибке версия не публикуется и номер следующей версии не расходуется. [SchemaService.upload()](src/main/java/com/example/statemachine/service/SchemaService.java) · [SchemaValidator.validate()](src/main/java/com/example/statemachine/service/SchemaValidator.java)

### Сессия и переходы

1. `StateMachineService.createSession()` получает последний прототип, генерирует UUID и создаёт отдельный экземпляр в `initialState`. Клиент сохраняет `sessionId` и передаёт его в следующих запросах. UUID идентифицирует экземпляр. Учётной записи или проверки владельца в этом проекте нет.
2. `StateMachineInstance.snapshot()` возвращает состояние, ID машины, версию и имена исходящих событий в том же порядке, в каком переходы перечислены в JSON.
3. `StateMachineInstance.sendEvent()` ищет совпадение среди исходящих переходов текущего состояния. При успехе устанавливает `target` и возвращает новый снимок. При отсутствии совпадения выбрасывает `IllegalEventException` с текущим состоянием и доступными событиями.

[StateMachineService.java](src/main/java/com/example/statemachine/service/StateMachineService.java) · [StateMachinePrototype.createInstance()](src/main/java/com/example/statemachine/prototype/StateMachinePrototype.java) · [StateMachineInstance.java](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java)

### Prototype и согласование запросов

Опубликованный `StateMachinePrototype` знает номер схемы и её неизменяемое определение. `clone()` создаёт копию прототипа с тем же определением, а `createInstance()` создаёт самостоятельный экземпляр с собственным `currentState`. Поэтому переход одной сессии не меняет состояние другой и не изменяет опубликованную схему.

В репозитории у каждой сессии есть постоянная запись `Session`. Чтение снимка, событие и замена экземпляра выполняются под блокировкой этой записи. Если началось событие, перезагрузка ждёт завершения обработки. Если первой началась перезагрузка, следующее событие обрабатывается новым экземпляром. Сессии используют разные блокировки. Одновременные HTTP-ответы могут прийти на клиент в другом порядке, поэтому интерфейсу проще отправлять изменяющие запросы одной сессии последовательно.

[StateMachinePrototype.java](src/main/java/com/example/statemachine/prototype/StateMachinePrototype.java) · [InstanceRepository.Session](src/main/java/com/example/statemachine/repository/InstanceRepository.java)

### Публикация и версии

1. `SchemaService.upload()` разбирает JSON и вызывает валидатор. После успешной проверки `SchemaRepository.publish()` присваивает следующий общий номер, сохраняет прототип и время публикации, затем делает версию последней. Повторная загрузка того же JSON тоже получает новый номер.
2. Счётчик общий для всех `machineId`. Новые сессии используют последнюю глобальную версию. Уже созданные экземпляры продолжают работать на своей версии.
3. `reload` заменяет экземпляр существующей сессии экземпляром последней глобальной схемы. `sessionId` сохраняется, а состояние сбрасывается в `initialState` даже при прежней версии. Если последняя схема имеет другой `id`, изменится и `machineId`. Для отсутствующей сессии возвращается `404`.
4. Версия сессии доступна как `schemaVersion` в снимке. Глобальная последняя версия доступна как `version` в ответе административного API. Полное определение известной версии можно прочитать по её номеру. Маршрута списка всех версий нет.

[SchemaService.java](src/main/java/com/example/statemachine/service/SchemaService.java) · [SchemaRepository.java](src/main/java/com/example/statemachine/repository/SchemaRepository.java) · [StateMachineService.reload()](src/main/java/com/example/statemachine/service/StateMachineService.java)

## Готовность к подключению Frontend

### Пользовательская часть

| Возможность | Статус | Файл и метод | Что учесть или исправить |
| --- | --- | --- | --- |
| Создание пользовательской сессии | Реализовано | [StateMachineController.createSession()](src/main/java/com/example/statemachine/controller/StateMachineController.java) | Сохранить возвращённый `sessionId` |
| Чтение текущего состояния | Реализовано | [StateMachineController.getSession()](src/main/java/com/example/statemachine/controller/StateMachineController.java) | Использовать `currentState` |
| Чтение доступных событий | Реализовано | [StateMachineInstance.getAvailableEvents()](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java) | Использовать `availableEvents` из снимка |
| Отправка события | Реализовано | [StateMachineController.sendEvent()](src/main/java/com/example/statemachine/controller/StateMachineController.java) | Передать JSON с полем `event` |
| Получение результата или `Illegal` | Реализовано | [StateMachineController.sendEvent()](src/main/java/com/example/statemachine/controller/StateMachineController.java), [GlobalExceptionHandler.handleIllegalEvent()](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java) | У `200` и `409` разные структуры |
| Обновление состояния после события | Реализовано | [StateMachineInstance.sendEvent()](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java) | Использовать `machine` из ответа |
| Перезагрузка с получением новой версии | Реализовано | [StateMachineService.reload()](src/main/java/com/example/statemachine/service/StateMachineService.java) | Сохраняет ID, возвращает начальный снимок последней схемы и `404` для неизвестной сессии |
| Чтение версии схемы сессии | Реализовано | [StateMachineInstance.snapshot()](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java) | Использовать `schemaVersion` |

### Административная часть

| Возможность | Статус | Файл и метод | Что учесть или исправить |
| --- | --- | --- | --- |
| Загрузка JSON-схемы | Реализовано | [AdminController.upload()](src/main/java/com/example/statemachine/controller/AdminController.java) | Отправить содержимое JSON |
| Публикация новой схемы | Реализовано | [SchemaService.upload()](src/main/java/com/example/statemachine/service/SchemaService.java), [SchemaRepository.publish()](src/main/java/com/example/statemachine/repository/SchemaRepository.java) | Публикация происходит сразу после проверки |
| Получение результата и ошибок загрузки | Реализовано | [AdminController.upload()](src/main/java/com/example/statemachine/controller/AdminController.java), [GlobalExceptionHandler.handleSchemaValidation()](src/main/java/com/example/statemachine/controller/GlobalExceptionHandler.java) | Доступны метаданные или первое нарушение. Для редактора отсутствуют список ошибок и путь к полю |
| Получение опубликованной версии | Реализовано | [AdminController.latest()](src/main/java/com/example/statemachine/controller/AdminController.java) | Доступны номер версии, ID машины и сохранённое время публикации |
| Получение данных для графа состояний и переходов | Реализовано | [AdminController.getVersion()](src/main/java/com/example/statemachine/controller/AdminController.java), [SchemaRepository.getVersion()](src/main/java/com/example/statemachine/repository/SchemaRepository.java) | Использовать `definition.states` и `definition.initialState` |
| Данные для подсветки состояния и переходов | Реализовано | [StateMachineInstance.snapshot()](src/main/java/com/example/statemachine/runtime/StateMachineInstance.java), [AdminController.getVersion()](src/main/java/com/example/statemachine/controller/AdminController.java) | Совместить снимок с определением именно его `schemaVersion` |

## Договорённости для Frontend

### API и стек

Пользовательская и административная части опираются на семь маршрутов из [HTTP-контракта](#http-контракт). Общие типы описывают структуру ответов из этого раздела. При изменении API сначала обновляем контракт и согласуем правки общих файлов с владельцами обеих частей.

Стек Frontend — Vanilla TypeScript в строгом режиме, Vite, HTML, CSS и `fetch`. Для будущего графа предусмотрен SVG. Локальные адреса — `http://localhost:5173` для Frontend и `http://localhost:8080` для Backend. Vite использует порт `5173`. Базовый адрес API по умолчанию — `http://localhost:8080/api`, его можно переопределить через `VITE_API_BASE_URL`. [Настройки CORS](#настройки-cors) · [api.ts](frontend/src/api.ts)

### Структура и ответственность

Текущий каркас Vite использует один HTML-вход и плоскую структуру `src/`.

```text
frontend/
├── src/
│   ├── main.ts
│   ├── api.ts
│   ├── types.ts
│   └── style.css
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── node_modules/
```

| Роль | Файлы и ответственность |
| --- | --- |
| Разработчик пользовательской части | Восстановление сессии, состояние экрана, события и перезагрузка. |
| Разработчик административной части | Загрузка схем, сообщения об ошибках и граф. |
| Ответственный за интеграцию | Общие точки входа `index.html` и `main.ts`, базовые стили `style.css`, настройки сборки, адрес API в `api.ts` и контрактные типы в `types.ts`. |

Ответственного за интеграцию нужно назначить по имени. Изменения `api.ts` и `types.ts` согласуют владельцы обеих частей.

### Поведение в спорных ситуациях

| Ситуация | Поведение Frontend |
| --- | --- |
| Сохранённый `sessionId` получил `404 NOT_FOUND` | Удаляем старый ID, создаём новую сессию и сообщаем о сбросе состояния. |
| Событие получило `409 Illegal` | Показываем `message` и берём `currentState` и `availableEvents` с верхнего уровня ответа. При `200` используем снимок из `machine`. |
| Во время события нажали другую кнопку события или `reload` | Блокируем изменяющие действия этой сессии до завершения текущего запроса. |
| Ответ на событие потерян | Перед следующей отправкой восстанавливаем снимок через GET. Событие автоматически не повторяем, поскольку Backend мог уже выполнить переход. |
| Опубликована новая версия | Существующая сессия остаётся на своей версии. По явному `reload` берём возвращённый начальный снимок и при смене версии загружаем её определение. |
| Схема отклонена при загрузке | Оставляем выбранный JSON, показываем `message` и сохраняем на экране метаданные последней успешной публикации. |
| Схема для графа сессии недоступна | Показываем ошибку у графа и продолжаем отображать состояние и доступные события по снимку. Граф привязываем к `schemaVersion` сессии. |

## Настройки CORS

Для локального Vite разрешён источник `http://localhost:5173`. Правило действует на `/api/**` для методов `GET` и `POST`, заголовков `Accept` и `Content-Type`. Preflight `OPTIONS` обрабатывает Spring MVC. Для разрешённого origin ответ содержит `Access-Control-Allow-Origin: http://localhost:5173`. Cookies и режим credentials не требуются.

С адреса `http://localhost:5173` можно напрямую вызывать `http://localhost:8080/api/…`. Источники с другим хостом, портом или схемой, включая `http://127.0.0.1:5173`, этим правилом не разрешены. Если Vite работает через прокси того же origin, в браузере можно использовать относительные URL `/api/…`. [ApiCorsConfiguration.addCorsMappings()](src/main/java/com/example/statemachine/config/ApiCorsConfiguration.java)

## Проблемы и ограничения

- **Сессии и версии хранятся в памяти процесса.** Перезапуск удаляет их и начинает нумерацию со встроенной схемы версии `1`. Старый `sessionId` получает `404`, заново создать сессию можно через `POST /api/sessions`. Кэш определений на клиенте относится к одному запуску Backend.
- **Публикация происходит сразу.** API позволяет читать определения по известным номерам. Списка версий, редактирования черновиков и переключения сессии на произвольную версию нет.
- **Ошибки схемы сообщаются по одной.** Ответ содержит строку `message`. Отдельного поля с путём к свойству или массива всех ошибок нет.
- **Проект рассчитан на локальный учебный запуск.** Отсутствуют аутентификация администратора, проверка владельца сессии, TTL сессий, прикладной лимит размера JSON, постоянное хранилище и распределённая синхронизация.

## Результаты проверки

При проверке патча [backend first rework](backend%20first%20rework.md) на JDK `21.0.10` и Maven `3.9.11` команда `mvn test` завершилась успешно. Прошли **37 проверок**, из них 29 интеграционных с реальными HTTP-запросами к встроенному Tomcat на свободном порту. Ошибок, падений и пропущенных проверок нет.

| Проверка | Что подтверждено |
| --- | --- |
| Сессии и события | Создание и чтение сессии, независимость двух экземпляров, допустимый переход, `Illegal` без изменения состояния, чтение доступных событий |
| Схемы и версии | Публикация корректной схемы, отклонение некорректных, отсутствие пропуска номера, старая версия у существующего клиента, новая версия у нового клиента |
| Перезагрузка и конкуренция | Сброс на начальное состояние последней схемы с сохранением ID, `404` без создания для неизвестного ID, ожидание параллельного события той же сессии и независимость второй сессии |
| Метаданные и граф | Полные определения последней и предыдущей схем, цели переходов и версия, `404` для отсутствующей схемы, стабильное время публикации во всех ответах |
| Ошибки и CORS | Формат прикладных ошибок, preflight и запросы с `http://localhost:5173`, отказ на предзапрос для другого origin |

Дополнительно собранный JAR запустили на штатном порту `8080`. Все семь прикладных маршрутов проверены HTTP-запросами. Предзапрос с origin Vite получил `200` и разрешающий заголовок, предзапрос с другого порта получил `403`.

Для повторной проверки выполните `mvn test` из корня проекта. [StateMachineApiTest.java](src/test/java/com/example/statemachine/StateMachineApiTest.java) · [SchemaVersionIsolationTest.java](src/test/java/com/example/statemachine/SchemaVersionIsolationTest.java)

## Пользовательский сценарий

Пример предполагает чистый запуск со встроенной схемой. Во всех запросах после первого используйте полученный `sessionId`.

| Шаг | Запрос | Ожидаемый результат |
| --- | --- | --- |
| 1. Создать сессию | `POST /api/sessions` без тела | `200`, сохраните `sessionId`. Состояние `start`, доступно `begin`, версия `1` |
| 2. Прочитать снимок | `GET /api/sessions/{sessionId}` | `200`, используйте `currentState` и `availableEvents` |
| 3. Проверить недоступное событие | `POST /api/sessions/{sessionId}/events`, тело `{"event":"finish"}` | `409 Illegal`, состояние остаётся `start`, доступно `begin` |
| 4. Начать переход | `POST /api/sessions/{sessionId}/events`, тело `{"event":"begin"}` | `200`, в `machine` состояние `process`, доступны `finish` и `cancel` |
| 5. Завершить | `POST /api/sessions/{sessionId}/events`, тело `{"event":"finish"}` | `200`, в `machine` состояние `end`, список событий пуст |
| 6. Опубликовать новую версию, если требуется проверить переключение | `POST /api/admin/schemas`, тело — [JSON схемы](#формат-схемы-и-поведение-машины) | `200`, публикуется версия `2`. GET сессии по-прежнему возвращает `schemaVersion: 1`, а GET последней публикации возвращает `version: 2` |
| 7. Перезагрузить | `POST /api/sessions/{sessionId}/reload` без тела | `200`, тот же `sessionId`, состояние `start`, доступно `begin`. Версия `2` после шага 6, иначе `1` |

Минимальная последовательность без публикации и проверки `Illegal` из PowerShell:

```powershell
$api = 'http://localhost:8080/api'
$headers = @{ Accept = 'application/json' }

$session = Invoke-RestMethod -Method Post -Uri "$api/sessions" -Headers $headers
$sessionUrl = "$api/sessions/$($session.sessionId)"

Invoke-RestMethod -Method Get -Uri $sessionUrl -Headers $headers

$result = Invoke-RestMethod -Method Post -Uri "$sessionUrl/events" `
  -Headers $headers -ContentType 'application/json' -Body '{"event":"begin"}'
$result.machine

Invoke-RestMethod -Method Post -Uri "$sessionUrl/reload" -Headers $headers
```

## Административный сценарий и граф

1. Прочитайте `GET /api/admin/schemas/latest`. Покажите `version`, `machineId` и `uploadedAt`.
2. При загрузке файла отправьте его содержимое в `POST /api/admin/schemas` с `Content-Type: application/json`. При `400` покажите `message`. При `200` сохраните `version` из ответа. Публикация к этому моменту уже завершилась.
3. Вызовите `GET /api/admin/schemas/{version}`, используя сохранённый номер. Для графа существующей сессии сначала прочитайте её снимок и возьмите `schemaVersion` из него. Это позволяет визуализировать старую версию после публикации новой.
4. Создайте узел для каждого `definition.states[].id`. Для каждого перехода началом ребра служит ID содержащего состояния, подписью — `event`, целью — `target`. Начальный узел задаёт `definition.initialState`.
5. Для подсветки активного узла используйте `currentState` из снимка. Подсвечивайте исходящие из него рёбра, чьи `event` входят в `availableEvents`. После события обновите подсветку по возвращённому снимку. После `reload` проверьте `schemaVersion` и загрузите определение новой версии при изменении номера.
