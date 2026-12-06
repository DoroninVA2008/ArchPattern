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