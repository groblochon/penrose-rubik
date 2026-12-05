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


interface RubikCubeProps {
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

// Face colours borrowed from joews/rubik-js:
// [red, green, blue, orange, yellow, white]
const RUBIK_FACE_COLORS = [0xC41E3A, 0x009E60, 0x0051BA, 0xFF5800, 0xFFD500, 0xFFFFFF]

const STICKERS_PER_SIDE = 3
const FULL_SPIN = Math.PI * 2
const SPIN_SPEED = Math.PI * 3

const addRoundedRect = (context: CanvasRenderingContext2D,
                        x: number,
                        y: number,
                        width: number,
                        height: number,
                        radius: number) => {
    context.moveTo(x + radius, y)
    context.arcTo(x + width, y, x + width, y + height, radius)
    context.arcTo(x + width, y + height, x, y + height, radius)
    context.arcTo(x, y + height, x, y, radius)
    context.closePath()
}

const createStickerTexture = (faceColor: number) => {
    const canvasSize = 256,
          canvas = document.createElement('canvas')

    canvas.width = canvasSize
    canvas.height = canvasSize

    const context = canvas.getContext('2d')!

    context.fillStyle = '#111111'
    context.fillRect(0, 0, canvasSize, canvasSize)

    const gap = canvasSize * 0.06,
          stickerSize = (canvasSize - gap * (STICKERS_PER_SIDE + 1)) / STICKERS_PER_SIDE,
          radius = stickerSize * 0.18

    context.fillStyle = '#' + faceColor.toString(16).padStart(6, '0')

    for(let row = 0; row < STICKERS_PER_SIDE; row++) {
        for(let column = 0; column < STICKERS_PER_SIDE; column++) {
            const x = gap + column * (stickerSize + gap),
                  y = gap + row * (stickerSize + gap)

            context.beginPath()
            addRoundedRect(context, x, y, stickerSize, stickerSize, radius)
            context.fill()
        }
    }

    const texture = new THREE.CanvasTexture(canvas)

    texture.colorSpace = THREE.SRGBColorSpace

    return texture
}

let rubikMaterialsCache: THREE.MeshStandardMaterial[] | null = null

const getRubikMaterials = () => {
    if(!rubikMaterialsCache) {
        rubikMaterialsCache = RUBIK_FACE_COLORS.map(faceColor => new THREE.MeshStandardMaterial({
            map: createStickerTexture(faceColor),
            roughness: 0.35,
            metalness: 0.05,
        }))
    }

    return rubikMaterialsCache
}

const RubikCube = ({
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

    const cubeGeometry = useCubeGeometry(size, !isRotating && isLast, isInverted)

    useCubeRotation(groupRef, isRotating)

    useFrame((_state, delta) => {
        const spinner = spinnerRef.current

        if(!spinner || !remainingSpin.current)
            return

        const step = Math.min(remainingSpin.current, SPIN_SPEED * delta)

        spinner.rotation.y += step
        remainingSpin.current -= step

        if(remainingSpin.current <= 0.0001) {
            remainingSpin.current = 0
            spinner.rotation.y = 0
        }
    })

    const handleTwirl = useCallback((event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation()
        remainingSpin.current = FULL_SPIN
    },[])

    const rubikMaterials = useMemo(() => isRubik
        ? getRubikMaterials()
        : undefined, [ isRubik ])

    const rotationY = isInverted ? -cubeRotationY : cubeRotationY

    return (
        <group {...{
            ref: groupRef,
            position: [positionX, positionY, 0],
            rotation: [0, degToRad(rotationY), degToRad(45)],
            onClick: handleTwirl,
        }}>
            <group ref={ spinnerRef }>
                { arraify(cubeGeometry).map((slicedGeometry, idx) => (
                    <mesh key={ 'face-group_' + idx } {...{
                        geometry: slicedGeometry,
                        renderOrder: (idx && isLast) ? 0 : order,
                        material: rubikMaterials,
                    }}>
                        { rubikMaterials
                            ?   undefined
                            :   <meshStandardMaterial {...{
                                    color,
                                    roughness: 2,
                                    metalness: 2,
                                }}/>
                        }
                    </mesh>
                ))}
            </group>
        </group>
    )
}

export default RubikCube
