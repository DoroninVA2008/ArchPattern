import { State } from './patterns/state'

export function parseSchema(schemaText: string): { initialStateId: string; states: Map<string, State> } {
    const schemaLines = schemaText.split(/\r?\n/)
    const lines: string[] = []
    let count = 0

    for (const schemaLine of schemaLines) {
        const cleanLine = schemaLine.trim()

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

    for (const line of lines) {
        const parts = line.split(':').map(p => p.trim())
	
        if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
            throw new Error(`Формат неверный в строке: "${line}"`)
        }

	    const [source, event, target] = parts

            if (!initialStateId) {
                initialStateId = source
            }
	
            getOrCreateState(source).addTransition(event, target) 
            getOrCreateState(target)
        }

    return { initialStateId, states }
}