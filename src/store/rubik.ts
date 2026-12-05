import { makeAutoObservable } from 'mobx'


export interface RubikLayerMove {
    axis: 'x' | 'y' | 'z',
    layer: -1 | 0 | 1,
    direction: number,
}

export interface RubikCubeMoves {
    index: number,
    moves: RubikLayerMove[],
}

const findLastEntryIndex = (history: RubikCubeMoves[], index: number) => {
    for(let entryIndex = history.length - 1; entryIndex >= 0; entryIndex--) {
        if(history[entryIndex].index === index)
            return entryIndex
    }

    return -1
}

class RubikAnimationStore {
    isRunning = false
    currentIndex: number | null = null
    mode: 'shuffle' | 'solve' | null = null
    isLooping = true

    private plan: number[] = []
    private planCursor = 0
    private history: RubikCubeMoves[] = []
    private lastTotalCubes = 0

    constructor() {
        makeAutoObservable(this)
    }

    // Keeps alternating shuffle -> solve -> shuffle forever, around the triangle
    startLoop(totalCubes: number) {
        this.lastTotalCubes = totalCubes

        if(this.isRunning || totalCubes < 1)
            return

        this.shuffle(totalCubes)
    }

    toggleLoop() {
        this.isLooping = !this.isLooping
    }

    // Visits every cube once, around the triangle
    shuffle(totalCubes: number) {
        this.lastTotalCubes = totalCubes

        if(this.isRunning || totalCubes < 1)
            return

        this.plan = Array.from({ length: totalCubes }, (_undefined, index) => index)
        this.mode = 'shuffle'

        this.startSequence()
    }

    // Replays every recorded move in reverse, cube by cube around the triangle
    solve() {
        if(this.isRunning || !this.history.length)
            return

        this.plan = [ ...this.history ].reverse().map(entry => entry.index)
        this.mode = 'solve'

        this.startSequence()
    }

    recordMoves(index: number, moves: RubikLayerMove[]) {
        this.history.push({ index, moves })
    }

    consumeSolveMoves(index: number): RubikLayerMove[] | null {
        const entryIndex = findLastEntryIndex(this.history, index)

        if(entryIndex < 0)
            return null

        return this.history.splice(entryIndex, 1)[0].moves
    }

    completeCube() {
        this.planCursor++

        if(this.planCursor < this.plan.length) {
            this.currentIndex = this.plan[this.planCursor]
            return
        }

        this.plan = []
        this.planCursor = 0
        this.currentIndex = null
        this.mode = null
        this.isRunning = false

        this.continueLoop()
    }

    private continueLoop() {
        if(!this.isLooping || !this.lastTotalCubes)
            return

        if(this.history.length)
            this.solve()
        else
            this.shuffle(this.lastTotalCubes)
    }

    private startSequence() {
        this.planCursor = 0
        this.currentIndex = this.plan[0]
        this.isRunning = true
    }
}

export const rubikAnimationStore = new RubikAnimationStore()
