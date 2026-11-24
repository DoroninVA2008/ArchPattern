import type { StateNode, StateMachineSchema } from '../types/stateMachine'

export interface Prototype<T> {
  clone(): T;
}

// Прототип для отдельного состояния стейт-машины
export class StateNodePrototype implements Prototype<StateNode> {
  private source: StateNode;

  constructor(source: StateNode) {
    this.source = source;
  }

  public clone(newId?: string): StateNode {
    const generatedId = newId || `${this.source.id}_copy_${Math.floor(Math.random() * 100)}`;
    
    // Глубокое копирование состояния и вложенного объекта outgoing (id, сообщение)
    return {
      id: generatedId,
      name: `${this.source.name}_copy`,
      outgoing: {
        id: `msg_${generatedId}`,
        message: `[Копия] ${this.source.outgoing.message}`,
      },
    };
  }
}

// Прототип для всей JSON-схемы целиком (удобно для версионирования или сброса)
export class SchemaPrototype implements Prototype<StateMachineSchema> {
  private schema: StateMachineSchema;

  constructor(schema: StateMachineSchema) {
    this.schema = schema;
  }

  public clone(): StateMachineSchema {
    return structuredClone(this.schema);
  }
}