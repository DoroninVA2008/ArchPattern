import type { StateNode, ProcessResult } from '../types/stateMachine'

// Общий интерфейс для старого и нового процессоров
export interface IStateProcessor {
  process(state: StateNode): Promise<ProcessResult>;
}

// 1. Старый процессор (Legacy) — работает локально по старой логике
export class LegacyStateProcessor implements IStateProcessor {
  public async process(state: StateNode): Promise<ProcessResult> {
    return {
      state,
      outgoing: {
        id: state.outgoing.id,
        message: `[Legacy v1] ${state.outgoing.message}`,
      },
      processedBy: 'LEGACY_ENGINE',
    };
  }
}

// 2. Новый процессор (Modern) — сюда позже подключается fetch/WebSocket к BackEnd
export class ModernStateProcessor implements IStateProcessor {
  public async process(state: StateNode): Promise<ProcessResult> {
    // ЗАГЛУШКА: Когда договоритесь с BackEnd, замените этот блок на запрос к серверу:
    // const response = await fetch('/api/process', { method: 'POST', body: JSON.stringify(state) });
    // return response.json();

    return {
      state,
      outgoing: {
        id: `${state.outgoing.id}_v2`,
        message: `[Modern API v2] Обработано новым ядром: ${state.outgoing.message}`,
      },
      processedBy: 'MODERN_ENGINE',
    };
  }
}

// 3. Сам паттерн «Душитель» (маршрутизатор между старым и новым движком)
export class StranglerStateProcessor implements IStateProcessor {
  private legacyEngine: IStateProcessor;
  private modernEngine: IStateProcessor;
  private migratedStateIds: Set<string>;

  constructor(initialMigratedIds: string[] = ['1']) {
    this.legacyEngine = new LegacyStateProcessor();
    this.modernEngine = new ModernStateProcessor();
    this.migratedStateIds = new Set(initialMigratedIds);
  }

  // Включить или выключить миграцию конкретного состояния на новый движок
  public toggleMigration(stateId: string): void {
    if (this.migratedStateIds.has(stateId)) {
      this.migratedStateIds.delete(stateId);
    } else {
      this.migratedStateIds.add(stateId);
    }
  }

  public isMigrated(stateId: string): boolean {
    return this.migratedStateIds.has(stateId);
  }

  public async process(state: StateNode): Promise<ProcessResult> {
    if (this.migratedStateIds.has(state.id)) {
      return this.modernEngine.process(state);
    }
    return this.legacyEngine.process(state);
  }
}