import type { StateView, Listener } from '../shared/types'

export class ObServer {
    private currentState: StateView | null = null
    private listeners: Listener[] = []
    private count: number = 0

    subscribe(listener: Listener): void {
        this.listeners[this.count] = listener;
            this.count++
    }

    setState(newState: StateView): void {
        this.currentState = newState
         
        for (const listener of this.listeners) {
            listener(newState)
        }
    }

    getState(): StateView | null {
        return this.currentState
    }
}