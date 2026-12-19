import { State } from './patterns/state'

export function parseSchema(schemaText: string): { initialStateId: string; states: Map<string, State> } {
    if (schemaText.trim().startsWith('{')) {
        const data = JSON.parse(schemaText)
        const states = new Map<string, State>()

        for (let i = 0; i < data.states.length; i++) {
            const state = data.states[i]
            const node = new State(state.id)

            for (let j = 0; j < state.transitions.length; j++) {
                const transition = state.transitions[j]
                    node.addTransition(transition.event, transition.target)
            }

            states.set(state.id, node)
        }

        return { initialStateId: data.initialStateId, states }
    }

    const schemaLines = schemaText.split(/\r?\n/)
    const lines: string[] = []
    let count = 0

    for (let i = 0; i < schemaLines.length; i++) {
        const cleanLine = schemaLines[i].trim()

        if (cleanLine !== '') {
            lines[count] = cleanLine
                count++
        }
    }

    if (lines.length === 0) {
        throw new Error ('Файл схемы пустой')
    }

    const states = new Map<string, State>()
    let initialStateId = ''

    const getOrCreateState = (id: string) => {
        if (!states.has(id)) {
            const node = new State(id)
                states.set(id, node)
        }

            return states.get(id)!
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const parts = line.split(':')
	    const source = parts[0].trim()
        const event = parts[1].trim()
        const target = parts[2].trim()

            if (parts.length !== 3 || !source || !event || !target) {
                throw new Error(`Формат неверный в строке: "${line}"`)
            }

            if (!initialStateId) {
                initialStateId = source
            }
	
            getOrCreateState(source).addTransition(event, target) 
            getOrCreateState(target)
        }

    return { initialStateId, states }
}