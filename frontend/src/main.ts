import type { ApiError, EventResponse, StateMachineSnapshot } from "./types";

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

// Хранение текущей сессии
let currentSession: StateMachineSnapshot | null = null;

// Защита от одновременной отправки запросов. Показывает, идет ли сейчас запрос к серверу. Я не дам тебе спамить кнопки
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

// Отображение данных сессии. Получаем из Session и отображаем в интерфейсе
const renderSession = (data: StateMachineSnapshot): void => {
    if (sessionId !== null) {
        sessionId.textContent = data.sessionId;
    }

    if (machineId !== null) {
        machineId.textContent = data.machineId;
    }
// Ублюдскому ТСу приходится пояснять, что это именно строка, а не число. Иначе он будет ругаться на несовпадение типов. Тк textcontent принимает только строку либо null
    if (schemaVersion !== null) {
        schemaVersion.textContent = String(data.schemaVersion);
    }

    if (currentState !== null) {
        currentState.textContent = data.currentState;
    }

    // Очищаем предыдущий список событий
    availableEvents?.replaceChildren();

    const transitions = data.availableTransitions ??
        data.availableEvents.map((event) => ({ event, target: undefined }));

    for (const { event, target } of transitions) {
        const item = document.createElement("li");
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = target === undefined ? event : `${event} → ${target}`;
        button.addEventListener("click", () => {
            if (eventInput instanceof HTMLInputElement) {
                eventInput.value = event;
                void handleSendEvent();
            }
        });

        item.append(button);
        availableEvents?.append(item);
    }
};

// Создание новой сессии
const handleCreateSession = async (): Promise<void> => {
    // Защита от дебила, который не может подождать ответа от сервара и спамит кнопку
    if (requestInProgress) {
        return;
    }
// Вот тут уже и начинается запрос
    requestInProgress = true;

    try {
        const response = await fetch(`${API_URL}/sessions`, {
            method: "POST"
        });

        if (!response.ok) {
            await showApiError(response);
            return;
        }

        const data: StateMachineSnapshot = await response.json();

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
// Проверка на дебила. Сначала создай сессию, потом уже отправляй события. А то будет ошибка
    if (currentSession === null) {
        showResult("Сначала создайте сессию");
        return;
    }
// Так, тут мы првоеряем, что это действительно поле ввода, чтобы безопасно получить value.
    if (!(eventInput instanceof HTMLInputElement)) {
        return;
    }

    const eventName = eventInput.value;
// Не, ты не отправишь мне пустое событие, запрещаю.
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

        // Обработка Illegal и остальных ошибок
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

// По сути, тут нужно будет сделать перезагрузку сессии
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

        const data: StateMachineSnapshot = await response.json();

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

// Обрабатываем кнопочки, хехе. Кстати, тут еще и Паттерн наблюателя, потому что мы подписываемся на события кнопок и вызываем соответствующие функции. Вау, 3 строки кода, а уже паттерн
createSession?.addEventListener("click", handleCreateSession);
reload?.addEventListener("click", handleReload);
sendEvent?.addEventListener("click", handleSendEvent);
