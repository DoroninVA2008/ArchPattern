import type { StateIt } from '../types/StateMachine'

export class ProtoType {
    private source: StateIt

    constructor(source: StateIt) {
        this.source = source;
    }

    public clone(): StateIt {
        return {
            id: this.source.id + '_copy',
            name: this.source.name + '_copy',
            outGo: { 
                id: this.source.outGo.id + '_copy',
                message: this.source.outGo.message + '_copy',
            },
        };
    }
}