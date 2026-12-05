import * as THREE from 'three'

import type { RubikLayerMove } from 'store/rubik'


// The logo only ever shows white (top), red (right) and blue (left); each
// logo colour is therefore assigned to two opposite faces, so even a fully
// scrambled cube never shows a colour that is not in the logo
const RUBIK_FACE_COLORS = [0x0000FF, 0x0000FF, 0xFFFFFF, 0xFFFFFF, 0xFF0000, 0xFF0000]

const CUBIES_PER_SIDE = 3
const CUBIE_GAP_RATIO = 0.08
const LAYER_TURN = Math.PI / 2
const SHUFFLE_TURN_SPEED = 6
const RESOLVE_TURN_SPEED = 12
const MAX_RESOLVE_TURN_SPEED = 48
const PAUSE_MIN = 0.15
const PAUSE_EXTRA = 0.45
const SOLVED_DWELL = 1.5
const LAYER_TOLERANCE = 0.1

const RUBIK_AXES: Array<RubikLayerMove['axis']> = [ 'x', 'y', 'z' ],
      RUBIK_LAYERS: Array<RubikLayerMove['layer']> = [ -1, 0, 1 ],
      RUBIK_DIRECTIONS = [ -1, 1 ]

interface QueueMove extends RubikLayerMove {
    record: boolean,
}

export interface EngineControl {
    holdsToken: boolean,
    isSolvedShown: boolean,
    paused: boolean,
    onSolved: () => void,
    onRelease: () => void,
}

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
// then detached with its rubikPosition updated. Every cube shuffles
// on its own; the designated cube replays its moves backwards to resolve.
class MiniRubikEngine {
    // R3F mounts this single root; the engine re-parents cubies and pivot
    // strictly inside it, so React never sees an object being moved around
    readonly root = new THREE.Group()
    readonly cubies: THREE.Mesh[] = []

    private readonly step: number
    private readonly pivot = new THREE.Group()
    private queue: QueueMove[] = []
    private completedStack: RubikLayerMove[] = []
    private active: QueueMove | null = null
    private isResolving = false
    private pauseRemaining = 0.3
    private resolveSpeed = RESOLVE_TURN_SPEED
    private dwellRemaining = SOLVED_DWELL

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

                    this.root.add(cubie)
                    this.cubies.push(cubie)
                }
            }
        }

        this.root.add(this.pivot)
    }

    setRenderOrder(order: number) {
        this.root.renderOrder = order
        this.cubies.forEach(cubie => {
            cubie.renderOrder = order
        })
    }

    // Returns true when a move has just completed
    update(delta: number, control: EngineControl): boolean {
        if(this.active) {
            this.advance(delta)

            return false
        }

        if(control.paused)
            return false

        if(this.queue.length) {
            this.startMove()

            return false
        }

        if(this.isResolving) {
            this.isResolving = false
            this.dwellRemaining = SOLVED_DWELL
            control.onSolved()

            return true
        }

        if(control.isSolvedShown) {
            this.dwellRemaining -= delta

            if(this.dwellRemaining <= 0) {
                this.dwellRemaining = SOLVED_DWELL
                control.onRelease()
            }

            return false
        }

        if(control.holdsToken) {
            if(this.completedStack.length) {
                this.isResolving = true
                this.resolveSpeed = Math.min(
                    MAX_RESOLVE_TURN_SPEED,
                    Math.max(RESOLVE_TURN_SPEED, this.completedStack.length * 1.2),
                )

                const inverseMoves = [ ...this.completedStack ]
                    .reverse()
                    .map(move => ({ ...move, direction: -move.direction, record: false }))

                inverseMoves.forEach(move => this.queue.push(move))
                this.completedStack = []
            }
            else {
                this.dwellRemaining = SOLVED_DWELL
                control.onSolved()
            }

            return false
        }

        this.pauseRemaining -= delta

        if(this.pauseRemaining > 0)
            return false

        this.queue.push(this.randomMove())
        this.pauseRemaining = PAUSE_MIN + Math.random() * PAUSE_EXTRA

        return false
    }

    private randomMove(): QueueMove {
        return {
            axis: pickRandom(RUBIK_AXES),
            layer: pickRandom(RUBIK_LAYERS),
            direction: pickRandom(RUBIK_DIRECTIONS),
            record: true,
        }
    }

    private startMove() {
        const move = this.queue.shift()!

        this.active = move

        this.pivot.rotation.set(0, 0, 0)
        this.pivot.updateMatrixWorld()

        const layerCoord = move.layer * this.step

        this.cubies.forEach(cubie => {
            const rubikPosition = cubie.userData.rubikPosition as THREE.Vector3

            if(Math.abs(rubikPosition[move.axis] - layerCoord) <= this.step * LAYER_TOLERANCE)
                this.pivot.attach(cubie)
        })
    }

    private advance(delta: number) {
        const move = this.active!,
              speed = move.record ? SHUFFLE_TURN_SPEED : this.resolveSpeed

        this.pivot.rotation[move.axis] += move.direction * speed * delta

        const overshoot = (this.pivot.rotation[move.axis] - move.direction * LAYER_TURN) * move.direction

        if(overshoot >= 0) {
            this.pivot.rotation[move.axis] = move.direction * LAYER_TURN
            this.finishMove()

            if(move.record)
                this.completedStack.push({
                    axis: move.axis,
                    layer: move.layer,
                    direction: move.direction,
                })

            this.active = null
        }
    }

    private finishMove() {
        this.pivot.updateMatrixWorld()

        const attachedCubies = [ ...this.pivot.children ] as THREE.Mesh[]

        attachedCubies.forEach(cubie => {
            this.root.attach(cubie)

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
