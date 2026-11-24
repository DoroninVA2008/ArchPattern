import type { StateMachineSchema, StateNode, Transition } from '../types/stateMachine'

export interface IIterator<T> {
  current(): T | null;
  next(event?: string): T | null;
  hasNext(): boolean;
  reset(): void;
}

export class StateMachineIterator implements IIterator<StateNode> {
  private schema: StateMachineSchema;
  private currentStateId: string;

  constructor(schema: StateMachineSchema) {
    this.schema = schema;
    this.currentStateId = schema.initialStateId;
  }

  // Получить текущее состояние
  public current(): StateNode | null {
    return this.schema.states.find((s) => s.id === this.currentStateId) || null;
  }

  // Найти доступные переходы из текущего состояния
  public getAvailableTransitions(): Transition[] {
    return this.schema.transitions.filter((t) => t.from === this.currentStateId);
  }

  // Проверить, можно ли сделать следующий шаг
  public hasNext(): boolean {
    return this.getAvailableTransitions().length > 0;
  }

  // Перейти к следующему состоянию (по конкретному событию или по первому доступному пути)
  public next(event?: string): StateNode | null {
    const transitions = this.getAvailableTransitions();
    if (transitions.length === 0) return null;

    const targetTransition = event
      ? transitions.find((t) => t.event === event)
      : transitions[0];

    if (!targetTransition) return null;

    this.currentStateId = targetTransition.to;
    return this.current();
  }

  // Сброс в начальное состояние
  public reset(): void {
    this.currentStateId = this.schema.initialStateId;
  }
}