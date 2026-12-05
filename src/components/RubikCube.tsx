import { useCallback,
         useMemo,
         useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'

import { useCubeGeometry,
         useCubeRotation } from 'react-penrose-triangle/dist/util/hooks.js'
import { cubeRotationY } from 'react-penrose-triangle/dist/util/magicNumbers.js'
import { degToRad,
         arraify } from 'react-penrose-triangle/dist/util/index.js'

import { rubikAnimationStore } from 'store/rubik'
import MiniRubikEngine from 'components/MiniRubikEngine'


interface RubikCubeProps {
    index?: number,
    order?: number,
    positionX?: number,
    positionY?: number,
    size?: number,
    isLast?: boolean,
    isRotating?: boolean,
    isInverted?: boolean,
    isRubik?: boolean,
    color?: string,
}

const FULL_SPIN = Math.PI * 2
const TWIRL_SPEED = Math.PI * 3

const RubikCube = ({
    index = 0,
    order = 1,
    positionX = 0,
    positionY = 0,
    size = 1,
    isLast = false,
    isRotating = false,
    isInverted = false,
    isRubik = false,
    color,
}: RubikCubeProps) => {
    const groupRef = useRef<THREE.Group>(null),
          spinnerRef = useRef<THREE.Group>(null),
          remainingSpin = useRef(0)

    const engine = useMemo(() => isRubik
        ? new MiniRubikEngine(size)
        : null, [ isRubik, size ])

    const cubeGeometry = useCubeGeometry(size, !isRubik && !isRotating && isLast, isInverted)

    useCubeRotation(groupRef, isRotating)

    useFrame((_state, delta) => {
        const spinner = spinnerRef.current

        if(!spinner)
            return

        if(remainingSpin.current > 0) {
            const step = Math.min(remainingSpin.current, TWIRL_SPEED * delta)

            spinner.rotation.y += step
            remainingSpin.current -= step

            if(remainingSpin.current <= 0.0001) {
                remainingSpin.current = 0
                spinner.rotation.y = 0
            }
        }

        if(!engine)
            return

        engine.update(delta, spinner)

        if(rubikAnimationStore.currentIndex === index) {
            if(!engine.isClaimed && !engine.isBusy) {
                engine.isClaimed = true

                if(rubikAnimationStore.mode === 'shuffle') {
                    const moves = engine.randomShuffleMoves()

                    rubikAnimationStore.recordMoves(index, moves)
                    moves.forEach(move => engine.enqueue(move))
                }
                else if(rubikAnimationStore.mode === 'solve') {
                    const moves = rubikAnimationStore.consumeSolveMoves(index)

                    if(moves)
                        engine.enqueueInverse(moves)
                }
            }

            if(engine.isClaimed && !engine.isBusy) {
                engine.isClaimed = false
                rubikAnimationStore.completeCube()
            }
        }
    })

    const handleTwirl = useCallback((event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation()
        remainingSpin.current = FULL_SPIN
    },[])

    const rotationY = isInverted ? -cubeRotationY : cubeRotationY

    return (
        <group {...{
            ref: groupRef,
            position: [positionX, positionY, 0],
            rotation: [0, degToRad(rotationY), degToRad(45)],
            onClick: handleTwirl,
        }}>
            <group ref={ spinnerRef }>
                { engine
                    ?   engine.cubies.map(cubie => (
                            <primitive key={ cubie.uuid } object={ cubie } renderOrder={ order }/>
                        ))
                    :   arraify(cubeGeometry).map((slicedGeometry, idx) => (
                            <mesh key={ 'face-group_' + idx } {...{
                                geometry: slicedGeometry,
                                renderOrder: (idx && isLast) ? 0 : order,
                            }}>
                                <meshStandardMaterial {...{
                                    color,
                                    roughness: 2,
                                    metalness: 2,
                                }}/>
                            </mesh>
                        ))
                }
            </group>
        </group>
    )
}

export default RubikCube
