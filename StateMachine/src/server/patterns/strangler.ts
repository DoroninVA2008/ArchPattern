import { StateView, WorkResponse } from '../../shared/types'
import { Process, ProtoType } from './prototype'
import { parseSchema } from '../parser'
import { Command } from './command'

export class Strangler {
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

    getSessionView(sessionId: string): StateView {
        const instance = this.getSession(sessionId)

            return instance.getView()
    }

    cloneSession(oldSessionId: string, newSessionId: string): StateView {
        const original = this.getSession(oldSessionId)
        const copy = original.clone(newSessionId)

            this.sessions.set(newSessionId, copy)

                return copy.getView()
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