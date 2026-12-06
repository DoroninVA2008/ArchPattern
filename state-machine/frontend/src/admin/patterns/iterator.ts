import type { StateMachineDefinition, StateDefinition, TransitionDefinition } from '../../types'

export class SchemaIterator {
    private schema: StateMachineDefinition
    private currentStateId: string

    constructor(schema: StateMachineDefinition) {
        this.schema = schema
        this.currentStateId = schema.initialState
    }

    public current(): StateDefinition | undefined { 
        return this.schema.states.find((s) => s.id === this.currentStateId)
    }

    public getAvailableTransitions(): TransitionDefinition[] {
        const state = this.current()

        return state ? state.transitions : []
    }

    public next(event: string): StateDefinition | undefined {
        const found = this.getAvailableTransitions().find((t) => t.event === event);
        if (!found) return undefined
        this.currentStateId = found.target 
        return this.current()
    }

    public reset(): void {
        this.currentStateId = this.schema.initialState
    }
}