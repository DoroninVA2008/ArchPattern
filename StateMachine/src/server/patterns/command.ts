import { StateView, WorkResponse } from '../../shared/types'
import { Proccess, ProtoType } from './prototype'
import { parseSchema } from '../parser'

export class Command {
    public readonly sessionId: string
    public readonly event: string

    constructor (sessionId: string, event: string) {
        this.sessionId = sessionId
        this.event = event
    }
}

export class Executor {
    private currentPrototype: ProtoType
    private sessions = new Map<string, Process>()
    private versionCounter = 1

    constructor(initialSchemaText: string, schemaName: string) {
        const parsed = parseSchema(initialSchemaText)

        this.currentPrototype = new ProtoType(this.versionCounter, schemaName, parsed.initialStateId, parsed.states)
    }

    createSession(sessionId: string): StateView {
        const instance = this.currentPrototype.clone(sessionId)

        this.sessions.set(sessionId, instance) 

        return instance.getView()
    }

    getSession(sessionId: string): Process {
        const instance = this.sessions.get(sessionId)

        if (!instance) {
            throw new Error('Сессия не найдена')
        }
            else {
                return instance
            }
    }

    work(instance: Process, command: Command): WorkResponse {
        const currentNode = instance.states.get(instance.currentStateId)

        try {
            if (!currentNode) throw new Error('Состояние не найдено')
                
            const nextId = currentNode.handleEvent(command.event) 
                instance.currentStateId = nextId 
                
                return { 
                    ok: true, 
                        message: 'Переход выполнен', 
                            state: instance.getView() 
                }
        }

        catch (err: any) { 
            return { 
                ok: false, 
                    message: err.message, 
                        state: instance.getView()
            }
        }
    }

    reloadSchema(newSchemaText: string, newSchemaName: string): void {
        const parsed = parseSchema(newSchemaText)
            this.versionCounter++
                this.currentPrototype = new ProtoType(this.versionCounter, newSchemaName, parsed.initialStateId, parsed.states)
    }
}