import fs from 'node:fs'
import { parseSchema } from './server/parser'

const text = fs.readFileSync('./schemas/schema-v2.txt', 'utf-8')

const { initialStateId, states } = parseSchema(text)

console.log('Начальное состояние:', initialStateId)
console.log('Всего узлов в HashMap:', states.size)

const state1 = states.get(initialStateId)!
const nextId = state1.handleEvent('login')

    console.log('После события "login" перешли в состояние:', nextId)

    try {
        state1.handleEvent('logout')
    } 
        catch (err: any) {
            console.log('Ожидаемая ошибка при неверном событии:', err.message)
        }