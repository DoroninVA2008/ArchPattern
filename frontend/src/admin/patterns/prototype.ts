import type { StateMachineDefinition, StateDefinition, TransitionDefinition } from '../../types'

export class SchemaProtoType {
  private schema: StateMachineDefinition

  constructor(schema: StateMachineDefinition) {
    this.schema = schema
  }

  public clone(): StateMachineDefinition {
    const copiedStates: StateDefinition[] = []

    for (const ss of this.schema.states) {
      const copiedTransitions: TransitionDefinition[] = []
      for (const sstr of ss.transitions) {
        copiedTransitions.push({ event: sstr.event, target: sstr.target })
      }
      copiedStates.push({ id: ss.id, transitions: copiedTransitions })
    }

    return {
      id: this.schema.id,
      initialState: this.schema.initialState,
      states: copiedStates,
    }
  }

  public cloneState(stateId: string): StateDefinition | null {
    for (const tsst of this.schema.states) {
      if (tsst.id === stateId) {
        const copiedTransitions: TransitionDefinition[] = []
        for (const tst of tsst.transitions) {
          copiedTransitions.push({ event: tst.event, target: tst.target })
        }
        const suffix = this.schema.states.length + 1
        return {
          id: `${tsst.id}Copy${suffix}`,
          transitions: copiedTransitions,
        }
      }
    }
    return null
  }
}