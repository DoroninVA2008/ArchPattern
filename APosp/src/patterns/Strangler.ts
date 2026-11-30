import type { StateMachine } from '../types/StateMachine'
import { MockSchema, ApiServer } from '../datas/MockSchema'

export class Strangler {
    private useRealApi: boolean = false
    private currentSchema: StateMachine = MockSchema

    public setUseRealApi(value: boolean): void {
        this.useRealApi = value;
    }


    isRealApi(): boolean {
        return this.useRealApi
    }

    async getSchema(): Promise<StateMachine> {
        if (this.useRealApi === true) {
            const res = await fetch(`${ApiServer}/api/admin/schemas/latest`) 
                const meta = await res.json();
                return {
  ...this.currentSchema,
  version: String(meta.version),
};
        }
            else {
                return MockSchema
            }
    }

    async publishSchema(newSchema: StateMachine): Promise<string> {
        const exists = newSchema.states.some((s) => s.id === newSchema.initialStateId)
        const backendPayload = {
  id: 'custom-machine',
  initialState: newSchema.initialStateId,
  states: newSchema.states.map((st) => ({
    id: st.id,
    transitions: newSchema.transitions
      .filter((t) => t.from === st.id)
      .map((t) => ({ event: t.event, target: t.to })),
  })),
};

        if (!exists) {
            throw new Error('Начальное состояние не найдено!')
        } 
        this.currentSchema = newSchema;

        if (this.useRealApi) {
            const res = await fetch(`${ApiServer}/api/admin/schemas`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(backendPayload),
});

if (!res.ok) {
  const errData = await res.json().catch(() => ({}));
  throw new Error(errData.message || `Ошибка сервера: ${res.status}`);
}
        }

            return 'Схема успешно опубликована!';
    }

      async startSession(): Promise<string> {
    if (this.useRealApi === true) {
      const res = await fetch(`${ApiServer}/api/sessions`, {
        method: 'POST',
      });
      const data = await res.json();
      return data.sessionId || data.id;
    } else {
      return 'local-session-1';
    }
  }

  async sendEvent(sessionId: string, event: string): Promise<void> {
    if (this.useRealApi === true) {
      const res = await fetch(`${ApiServer}/api/sessions/${sessionId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event }),
      });
      if (!res.ok) {
        throw new Error('Некорректное событие (Illegal)!');
      }
    }
  }

}