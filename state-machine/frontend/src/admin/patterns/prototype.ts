import type { StateMachineDefinition, StateDefinition } from '../../types'

export class SchemaProtoType {
  private schema: StateMachineDefinition;

  constructor(schema: StateMachineDefinition) {
    this.schema = schema;
  }

  public clone(): StateMachineDefinition {
    return {
        id: this.schema.id,
        initialState: this.schema.initialState,
        states: this.schema.states.map((st) => ({
            id: st.id,
            transitions: st.transitions.map((t) => ({ ...t })),
        })),
    };
    }

  cloneState(stateId: string): StateDefinition | null {
    const target = this.schema.states.find((s) => s.id === stateId)
    
        if (!target) return null

            return {
                id: `${target.id}_copy`,
                    transitions: target.transitions.map((t) => ({ ...t })),
            }
  }
}