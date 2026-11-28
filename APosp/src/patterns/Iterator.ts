import type { StateMachine, StateIt, Transition } from '../types/StateMachine'

export class Iterator {
    private schema: StateMachine
    private currentStateId: string

    constructor(schema: StateMachine) {
        this.schema = schema
        this.currentStateId = schema.initialStateId
    }

    public current(): StateIt | null {
        return this.schema.states.find((s) => s.id === this.currentStateId) || null
    }

    public getAvailableTransitions(): Transition[] {
        return this.schema.transitions.filter((t) => t.from === this.currentStateId)
    }

    public next(event: string): StateIt | null {
        const found = this.getAvailableTransitions().find((t) => t.event === event)

        if (!found) return null;

        this.currentStateId = found.to;
        return this.current();
    }

    public reset(): void {
        this.currentStateId = this.schema.initialStateId
    }
}