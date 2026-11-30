import type { StateMachine, StateIt, Transition } from './types/StateMachine'

export function ParseTextSchema(rawText: string): StateMachine {
    const lines = rawText.split('\n').map((line) => line.trim()).filter(Boolean)

    if (lines.length === 0) throw new Error('Файл схемы пуст')

    const transitions: Transition[] = []
    const stateIds = new Set<string>()

    for (const line of lines) {
        const parts = line.split(':')

        if (parts.length !== 3) throw new Error('Неверный формат строки: ' + line)

            const [from, event, to] = parts.map((p) => p.trim())
            stateIds.add(from), stateIds.add(to)
            transitions.push({ from, event, to })
    }

    const states: StateIt[] = Array.from(stateIds).map((id) => ({
  id,
  name: `Состояние ${id}`,
  outGo: { id: `out_${id}`, message: `Активно состояние ${id}` },
}))

return {
  version: '1.0',
  initialStateId: transitions.from,
  states,
  transitions,
}

}