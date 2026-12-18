import type { Transition } from '../shared/types'

export class Iterator {
    private items: Transition[]
    private index: number = 0

    hasNext(): boolean { 
        return this.index < this.items.length 
    }

    next(): Transition {
        const item = this.items[this.index]
            this.index++ 
                return item
    }

    reset(): void {
        this.index = 0
    }

    constructor (items: Transition[] = []) {
        this.items = items || []
    }
}