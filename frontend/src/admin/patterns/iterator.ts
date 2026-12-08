import type { StateMachineDefinition, StateDefinition, TransitionDefinition } from '../../types'

export class SchemaIterator {
  private schema: StateMachineDefinition
  private currentStateId: string

  constructor(schema: StateMachineDefinition) {
    this.schema = schema
    this.currentStateId = schema.initialState
  }

  public current(): StateDefinition | undefined {
    for (const state of this.schema.states) {
      if (state.id === this.currentStateId) {
        return state
      }
    }
    return undefined
  }

  public getAvailableTransitions(): TransitionDefinition[] {
    const state = this.current()
    if (!state) return []
    return state.transitions
  }

  public next(event: string): StateDefinition | undefined {
    const transitions = this.getAvailableTransitions()
    for (const tr of transitions) {
      if (tr.event === event) {
        this.currentStateId = tr.target
        return this.current()
      }
    }
    return undefined
  }

  public reset(): void {
    this.currentStateId = this.schema.initialState
  }
}