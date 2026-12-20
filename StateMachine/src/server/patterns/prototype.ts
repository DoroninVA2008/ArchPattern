import { StateView } from '../../shared/types'
import { State } from './state'

export class Process {
    public readonly sessionId: string
    public readonly schemaVersion: number
    public readonly schemaName: string
    public readonly states: Map<string, State>
    public currentStateId: string

    constructor (sessionId: string, schemaVersion: number, schemaName: string, states: Map<string, State>, currentStateId: string) {
        this.sessionId = sessionId
        this.schemaVersion = schemaVersion
        this.schemaName = schemaName
        this.states = states
        this.currentStateId = currentStateId
    }

    public getView(): StateView {
        const node = this.states.get(this.currentStateId)

        if (!node) {
            throw new Error(`Состояние "${this.currentStateId}" не найдено`)
        }

        return { 
            sessionId: this.sessionId, 
                schemaVersion: this.schemaVersion, 
                    schemaName: this.schemaName,
                        currentStateId: this.currentStateId,
                            availableTransitions: node.getAvailableTransitions()
        }
    }

    public clone(newSessionId: string): Process {
        return new Process(
            newSessionId,
            this.schemaVersion,
            this.schemaName,
            this.states,
            this.currentStateId
        )
    }
}

export class ProtoType {
    public readonly version: number
    public readonly name: string 
    public readonly initialStateId: string
    public readonly states: Map<string, State>

    constructor (version: number, name: string, initialStateId: string, states: Map<string, State>) {
        this.version = version
        this.name = name
        this.initialStateId = initialStateId
        this.states = states
    }

    public clone(sessionId: string): Process {
        return new Process(
            sessionId,
            this.version,
            this.name,
            this.states,
            this.initialStateId
        )
    }
}