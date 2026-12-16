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
    const original = this.schema.states.find((s) => s.id === stateId)
    if (!original) return null

    const copy: StateDefinition = structuredClone(original)
    copy.id = `${original.id}_copy_${this.schema.states.length + 1}`
    return copy
  }
}