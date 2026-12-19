export class Iterator<T> {
    private items: T[]
    private index: number = 0

    hasNext(): boolean { 
        return this.index < this.items.length 
    }

    next(): T {
        const item = this.items[this.index]
            this.index++ 
                return item
    }

    reset(): void {
        this.index = 0
    }

    constructor (items: T[] = []) {
        this.items = items || []
    }
}