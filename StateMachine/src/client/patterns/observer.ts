import type { StateView, Listener } from '../../shared/types'

export class ObServer {
    private currentState: StateView | null = null
    private listeners: Listener[] = []
    private count: number = 0
    private history: string[] = []
    private historyCount: number = 0
    private sessions: StateView[] = []
    private sessionsCount: number = 0

    subscribe(listener: Listener): void {
        this.listeners[this.count] = listener;
            this.count++
    }

    setState(newState: StateView): void {
        this.currentState = newState
        this.saveSession(newState)
         
        for (let i = 0; i < this.count; i++) {
            this.listeners[i](newState)
        }
    }

    getState(): StateView | null {
        return this.currentState
    }

    addHistory(record: string): void {
        this.history[this.historyCount] = record
            this.historyCount++
    }

    getHistory(): string[] {
        return this.history
    }

    saveSession(state: StateView): void {
	    for (let i = 0; i < this.sessionsCount; i++) {
	        if (this.sessions[i].sessionId === state.sessionId) {
                this.sessions[i] = state

                    return
            }
        }

            this.sessions[this.sessionsCount] = state
                this.sessionsCount++
    }

    getSessions(): StateView[] {
        return this.sessions
    }
}