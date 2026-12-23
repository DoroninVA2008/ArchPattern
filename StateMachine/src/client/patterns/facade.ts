import type { StateView, WorkResponse } from '../../shared/types'

export class Facade {
    private baseUrl: string = 'http://localhost:8080/api'

    async startSession(): Promise<StateView> {
        const res = await fetch(`${this.baseUrl}/session`, { 
            method: 'POST' 
        })

            return res.json()
    }

    async cloneSession(sessionId: string): Promise<StateView> {
        const res = await fetch(`${this.baseUrl}/clone`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }), 
        })

            return res.json()
    }

    async sendEvent(sessionId: string, event: string): Promise<WorkResponse> {
        const res = await fetch(`${this.baseUrl}/work`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, event }), 
        })

            return res.json()
    }

    async getSessionState(sessionId: string): Promise<StateView> {
        const res = await fetch(`${this.baseUrl}/state`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }), 
        })

            return res.json()
    }

    async reloadSchema(schemaName: string): Promise<{ ok: boolean; message: string }> {
        const res = await fetch(`${this.baseUrl}/reload`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ schemaName }), 
        })

            return res.json()
    }
}