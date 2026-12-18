export interface Transition {
    event: string
    target: string
}

export interface StateView {
    sessionId: string
    schemaVersion: number
    schemaName: string
    currentStateId: string
    availableTransitions: Transition[]
}

export interface WorkResponse {
    ok: boolean
    message: string
    state: StateView
}


export type Listener = (state: StateView) => void