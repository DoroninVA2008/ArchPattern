import type { StateMachine } from '../types/StateMachine'
import { MockSchema } from '../datas/MockSchema'

export class Strangler {
    private useRealApi: boolean = false

    public setUseRealApi(value: boolean): void {
        this.useRealApi = value;
    }


    isRealApi(): boolean {
        return this.useRealApi
    }

    async getSchema(): Promise<StateMachine> {
        if (this.useRealApi === true) {
            const res = await fetch('http://localhost:8080/api/schema') 

                return res.json()
        }
            else {
                return MockSchema
            }
    }

    async publishSchema(newSchema: StateMachine): Promise<string> {
        const exists = newSchema.states.some((s) => s.id === newSchema.initialStateId)

        if (!exists) {
            throw new Error('Начальное состояние не найдено!')
        } 

        if (this.useRealApi) {
            await fetch('http://localhost:3000/api/schema', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSchema),
            });
        }

            return 'Схема успешно опубликована!';
    }
}