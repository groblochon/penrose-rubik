import * as THREE from 'three'

import type { RubikLayerMove } from 'store/rubik'


// Vivid palette of the Rubik's-penrose logo, assigned like a real
// Rubik's cube: [red, orange] on X, [white, yellow] on Y, [green, blue] on Z
const RUBIK_FACE_COLORS = [0xFF0000, 0xFF8C00, 0xFFFFFF, 0xFFFF00, 0x00FF00, 0x0000FF]

const CUBIES_PER_SIDE = 3
const CUBIE_GAP_RATIO = 0.08
const LAYER_TURN = Math.PI / 2
const LAYER_TURN_SPEED = 7
const MOVES_PER_SHUFFLE = 6
const LAYER_TOLERANCE = 0.1

const RUBIK_AXES: Array<RubikLayerMove['axis']> = [ 'x', 'y', 'z' ],
      RUBIK_LAYERS: Array<RubikLayerMove['layer']> = [ -1, 0, 1 ],
      RUBIK_DIRECTIONS = [ -1, 1 ]

const pickRandom = <T,>(values: T[]): T => values[Math.floor(Math.random() * values.length)]

// Unlit materials keep every face flat and vivid, like the logo
let sharedMaterials: THREE.MeshBasicMaterial[] | null = null

const getRubikMaterials = () => {
    if(!sharedMaterials) {
        sharedMaterials = RUBIK_FACE_COLORS.map(color => new THREE.MeshBasicMaterial({
            color,
        }))
    }

    return sharedMaterials
}

const snapToGrid = (value: number, step: number) => Math.round(value / step) * step

// Port of the move engine of joews/rubik.js, scoped to one 3x3x3 cube:
// a layer of cubies is attached to a pivot, rotated a quarter turn,
// then detached with its rubikPosition updated
class MiniRubikEngine {
    readonly cubies: THREE.Mesh[] = []
    isClaimed = false

    private readonly step: number
    private readonly pivot = new THREE.Group()
    private queue: RubikLayerMove[] = []
    private active: { axis: RubikLayerMove['axis'], direction: number } | null = null

    constructor(size: number) {
        this.step = size / CUBIES_PER_SIDE

        const cubieSize = this.step * (1 - CUBIE_GAP_RATIO),
              geometry = new THREE.BoxGeometry(cubieSize, cubieSize, cubieSize),
              materials = getRubikMaterials(),
              offset = (CUBIES_PER_SIDE - 1) / 2

        for(let x = 0; x < CUBIES_PER_SIDE; x++) {
            for(let y = 0; y < CUBIES_PER_SIDE; y++) {
                for(let z = 0; z < CUBIES_PER_SIDE; z++) {
                    const cubie = new THREE.Mesh(geometry, materials)

                    cubie.position.set(
                        (x - offset) * this.step,
                        (y - offset) * this.step,
                        (z - offset) * this.step,
                    )
                    cubie.userData.rubikPosition = cubie.position.clone()

                    this.cubies.push(cubie)
                }
            }
        }
    }

    get isBusy() {
        return !!this.active || this.queue.length > 0
    }

    randomShuffleMoves(): RubikLayerMove[] {
        const moves: RubikLayerMove[] = []

        for(let moveIndex = 0; moveIndex < MOVES_PER_SHUFFLE; moveIndex++) {
            moves.push({
                axis: pickRandom(RUBIK_AXES),
                layer: pickRandom(RUBIK_LAYERS),
                direction: pickRandom(RUBIK_DIRECTIONS),
            })
        }

        return moves
    }

    enqueue(move: RubikLayerMove) {
        this.queue.push(move)
    }

    enqueueInverse(moves: RubikLayerMove[]) {
        const reversedMoves = [ ...moves ].reverse()

        reversedMoves.forEach(move => {
            this.enqueue({ ...move, direction: -move.direction })
        })
    }

    // Advances the current layer turn; returns true when a move has just completed
    update(delta: number, spinner: THREE.Group): boolean {
        if(!this.active && this.queue.length)
            this.startMove(spinner)

        if(!this.active)
            return false

        const { axis, direction } = this.active,
              pivot = this.pivot

        pivot.rotation[axis] += direction * LAYER_TURN_SPEED * delta

        const overshoot = (pivot.rotation[axis] - direction * LAYER_TURN) * direction

        if(overshoot >= 0) {
            pivot.rotation[axis] = direction * LAYER_TURN
            this.finishMove(spinner)

            return true
        }

        return false
    }

    private startMove(spinner: THREE.Group) {
        const move = this.queue.shift()!

        this.active = { axis: move.axis, direction: move.direction }

        this.pivot.rotation.set(0, 0, 0)
        this.pivot.updateMatrixWorld()

        if(this.pivot.parent !== spinner)
            spinner.add(this.pivot)

        const layerCoord = move.layer * this.step

        this.cubies.forEach(cubie => {
            const rubikPosition = cubie.userData.rubikPosition as THREE.Vector3

            if(Math.abs(rubikPosition[move.axis] - layerCoord) <= this.step * LAYER_TOLERANCE)
                this.pivot.attach(cubie)
        })
    }

    private finishMove(spinner: THREE.Group) {
        this.pivot.updateMatrixWorld()

        const attachedCubies = [ ...this.pivot.children ] as THREE.Mesh[]

        attachedCubies.forEach(cubie => {
            spinner.attach(cubie)

            cubie.position.set(
                snapToGrid(cubie.position.x, this.step),
                snapToGrid(cubie.position.y, this.step),
                snapToGrid(cubie.position.z, this.step),
            )
            cubie.userData.rubikPosition = cubie.position.clone()
        })

        this.active = null
    }
}

export default MiniRubikEngine
