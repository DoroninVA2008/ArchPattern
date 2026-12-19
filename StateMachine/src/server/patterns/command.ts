export class Command {
    public readonly sessionId: string
    public readonly event: string

    constructor (sessionId: string, event: string) {
        this.sessionId = sessionId
            this.event = event
    }
}