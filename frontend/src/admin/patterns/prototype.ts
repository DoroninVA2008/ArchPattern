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