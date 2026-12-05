import { makeAutoObservable } from 'mobx'


export interface RubikLayerMove {
    axis: 'x' | 'y' | 'z',
    layer: -1 | 0 | 1,
    direction: number,
}

class RubikAnimationStore {
    isLooping = true
    // Cube currently shown solved; null until the first cube resolves
    solvedIndex: number | null = null
    // Cube designated to resolve next; travels around the triangle
    nextToSolve = 0

    private totalCubes = 0

    constructor() {
        makeAutoObservable(this)
    }

    // Arrow properties: stay bound when destructured in components
    startLoop = (totalCubes: number) => {
        this.totalCubes = totalCubes
        this.solvedIndex = null
        this.nextToSolve = 0
    }

    toggleLoop = () => {
        this.isLooping = !this.isLooping
    }

    completeSolve = (index: number) => {
        this.solvedIndex = index
    }

    // The solved cube goes back to shuffling and hands the token to the next
    // cube around the triangle
    releaseSolve = (index: number) => {
        this.solvedIndex = null

        if(this.totalCubes > 0)
            this.nextToSolve = (index + 1) % this.totalCubes
    }
}

export const rubikAnimationStore = new RubikAnimationStore()
