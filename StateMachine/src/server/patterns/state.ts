import { Transition } from '../../shared/types'

export class State {
    public readonly id: string
    private transitions = new Map<string, string>()

    constructor (id: string) {
        this.id = id
    }

    addTransition(event: string, target: string): void {
        if (this.transitions.has(event)) {
            throw new Error('Дублирующееся событие')
        }
        
            this.transitions.set(event, target)
    }

    handleEvent(event: string): string {
        const target = this.transitions.get(event)

        if (!target) { 
            throw new Error(`Событие "${event}" недопустимо в состоянии "${this.id}"`)
        }

            return target
    }

    getAvailableTransitions(): Transition[] {
        const result: Transition[] = []

            this.transitions.forEach((target, event) => {
                const result: Transition[] = []
                    let i = 0

                    this.transitions.forEach((target, event) => {
                        result[i] = { 
                            event, 
                                target
                        }
                            i++
                    })

                    return result
            })
    }
}