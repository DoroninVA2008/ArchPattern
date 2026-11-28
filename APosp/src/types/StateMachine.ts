export interface OutMes {
    id: string
    message: string
}

export interface StateIt {
    id: string
    name: string
    outGo: OutMes
}

export interface Transition {
    from: string
    to: string
    event: string
}

export interface StateMachine {
    version: string
    initialStateId: string
    states: StateIt[]
    transitions: Transition[]
}