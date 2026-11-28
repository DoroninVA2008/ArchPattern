import type { StateMachineSchema, ApiPublishResponse } from '../types/StateMachine'

const STORAGE_KEY = 'published_sm_schema';

const DEFAULT_PUBLISHED_SCHEMA: StateMachineSchema = {
  version: '1.0',
  initialStateId: '1',
  states: [
    {
      id: '1',
      name: 'login',
      outgoing: { id: 'out_1', message: 'Пользователь авторизован' },
    },
    {
      id: '2',
      name: 'dashboard',
      outgoing: { id: 'out_2', message: 'Рабочая область загружена' },
    },
    {
      id: '3',
      name: 'logout',
      outgoing: { id: 'out_3', message: 'Сессия закрыта' },
    },
  ],
  transitions: [
    { from: '1', to: '2', event: 'AUTH_OK' },
    { from: '2', to: '3', event: 'EXIT' },
    { from: '3', to: '1', event: 'LOGIN_AGAIN' },
  ],
};

// Паттерн «Душитель» (Strangler Fig): плавная миграция с Mock-сервера на реальный Backend
export class ApiStranglerService {
  private useRealBackend: boolean = false;
  private apiUrl: string = 'http://localhost:8080/api'; // Сюда позже подставишь порт Никиты

  public setUseRealBackend(enabled: boolean): void {
    this.useRealBackend = enabled;
  }

  public isUsingRealBackend(): boolean {
    return this.useRealBackend;
  }

  // Получение текущей опубликованной версии схемы
  public async fetchCurrentSchema(): Promise<{
    schema: StateMachineSchema;
    source: 'MOCK_BACKEND' | 'REAL_BACKEND';
  }> {
    if (this.useRealBackend) {
      const res = await fetch(`${this.apiUrl}/schema`);
      if (!res.ok) throw new Error(`Ошибка сервера Никиты: ${res.status}`);
      const data = await res.json();
      return { schema: data, source: 'REAL_BACKEND' };
    }

    // Mock-режим: имитация задержки сети и чтение из localStorage
    await new Promise((r) => setTimeout(r, 250));
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { schema: JSON.parse(saved), source: 'MOCK_BACKEND' };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PUBLISHED_SCHEMA));
    return { schema: DEFAULT_PUBLISHED_SCHEMA, source: 'MOCK_BACKEND' };
  }

  // Публикация новой схемы на Backend с валидацией
  public async publishSchema(rawJson: string): Promise<ApiPublishResponse> {
    if (this.useRealBackend) {
      const res = await fetch(`${this.apiUrl}/schema`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawJson,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка валидации на сервере');
      }
      return {
        success: true,
        version: data.version || '2.0',
        message: 'Схема принята реальным Backend!',
        schema: data,
        source: 'REAL_BACKEND',
      };
    }

    // Mock-валидация (имитирует логику проверки бэкенда)
    await new Promise((r) => setTimeout(r, 300));
    let parsed: StateMachineSchema;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Ошибка синтаксиса: файл не является валидным JSON');
    }

    if (!parsed.initialStateId || !Array.isArray(parsed.states) || !Array.isArray(parsed.transitions)) {
      throw new Error('Ошибка схемы: отсутствуют обязательные поля initialStateId, states или transitions');
    }

    const stateIds = new Set(parsed.states.map((s) => s.id));
    if (!stateIds.has(parsed.initialStateId)) {
      throw new Error(`Ошибка валидации: начальное состояние "${parsed.initialStateId}" не найдено в списке states`);
    }

    for (const tr of parsed.transitions) {
      if (!stateIds.has(tr.from) || !stateIds.has(tr.to)) {
        throw new Error(`Ошибка перехода (${tr.event}): указан несуществующий узел "${tr.from}" -> "${tr.to}"`);
      }
    }

    // Автоматическое повышение версии (например, 1.0 -> 1.1)
    const current = await this.fetchCurrentSchema();
    const oldVer = parseFloat(current.schema.version || '1.0');
    const nextVersion = (oldVer + 0.1).toFixed(1);

    const publishedSchema: StateMachineSchema = {
      ...parsed,
      version: nextVersion,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(publishedSchema));

    return {
      success: true,
      version: nextVersion,
      message: `Схема успешно опубликована! Новая версия: v${nextVersion}`,
      schema: publishedSchema,
      source: 'MOCK_BACKEND',
    };
  }
}