import { makeAutoObservable } from 'mobx'


export interface RubikMove {
    index: number,
    axis: 'x' | 'y' | 'z',
    turns: number,
}

const RUBIK_AXES: Array<RubikMove['axis']> = [ 'x', 'y', 'z' ],
      RUBIK_TURNS = [ -2, -1, 1, 2 ]

class RubikAnimationStore {
    isRunning = false
    current: RubikMove | null = null

    private queue: RubikMove[] = []
    private history: RubikMove[] = []
    private cursor = 0

    constructor() {
        makeAutoObservable(this)
    }

    shuffle(totalCubes: number) {
        if(this.isRunning || totalCubes < 1)
            return

        this.queue = []

        for(let index = 0; index < totalCubes; index++) {
            this.queue.push({
                index,
                axis: RUBIK_AXES[Math.floor(Math.random() * RUBIK_AXES.length)],
                turns: RUBIK_TURNS[Math.floor(Math.random() * RUBIK_TURNS.length)],
            })
        }

        this.history = [ ...this.history, ...this.queue ]

        this.startSequence()
    }

    solve() {
        if(this.isRunning || !this.history.length)
            return

        this.queue = [ ...this.history ]
            .reverse()
            .map(({ index, axis, turns }) => ({ index, axis, turns: -turns }))

        this.history = []

        this.startSequence()
    }

    completeCurrent() {
        const next = this.queue[this.cursor + 1]

        if(next) {
            this.cursor++
            this.current = next
        }
        else {
            this.queue = []
            this.cursor = 0
            this.current = null
            this.isRunning = false
        }
    }

    private startSequence() {
        this.cursor = 0
        this.current = this.queue[0]
        this.isRunning = true
    }
}

export const rubikAnimationStore = new RubikAnimationStore()
