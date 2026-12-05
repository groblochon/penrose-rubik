import { memo,
         useMemo,
         useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { observer } from 'mobx-react-lite'
import { defaultValues } from 'react-penrose-triangle'

import RubikCube from 'components/RubikCube'

import { useCubesData,
         useElementSizes,
         useTriangleRotation } from 'react-penrose-triangle/dist/util/hooks.js'
import { zoomCoefficient,
         triangleShiftY } from 'react-penrose-triangle/dist/util/magicNumbers.js'
import { degToRad } from 'react-penrose-triangle/dist/util/index.js'

import type { GeometryConfig,
              MaterialConfig,
              LightConfig,
              NumberLike } from 'react-penrose-triangle/dist/types'


// The package's default spot intensity (12.5) saturates plain coloured
// materials (e.g. green clips to cyan), so it is toned down in rubik mode
const RUBIK_LIGHT_SCALE = 0.25

interface RubikTriangleProps {
    cubesInSide: number,
    gapRatio: number,
    diameter: number,
    rotation: number,
    isInverted: boolean,
    isRubik: boolean,
    color: string,
    useAutoRotation: () => void,
}

const RubikTriangle = memo(({
    cubesInSide,
    gapRatio,
    diameter,
    rotation,
    isInverted,
    isRubik,
    color,
    useAutoRotation,
}: RubikTriangleProps
) => {
    const { cubeCenters,
            cubeSize } = useCubesData({ cubesInSide, gapRatio, diameter, isInverted })

    useAutoRotation()

    // Corner cubes are rendered once per adjoining side: group them under
    // one sequence index so they animate as a single cube around the triangle
    const cubePlacements = useMemo(() => {
        const positionIndices = new Map<string, number>(),
              placements: Array<{ key: string, x: number, y: number, index: number }> = []

        cubeCenters.forEach(line => line.forEach(({ x, y }) => {
            const key = x + '|' + y

            let sequenceIndex = positionIndices.get(key)

            if(sequenceIndex === undefined) {
                sequenceIndex = positionIndices.size
                positionIndices.set(key, sequenceIndex)
            }

            placements.push({ key, x, y, index: sequenceIndex })
        }))

        return placements
    }, [ cubeCenters ])

    const cubesTotal = cubePlacements.length

    return (
        <group rotation={ [0, 0, -degToRad(rotation)] }>
            <group position={ [0, triangleShiftY * diameter, 0] }>
                { cubePlacements.map(({ key, x, y, index }, idx) => (
                    <RubikCube key={ key + '_' + idx } {...{
                        index,
                        order: idx + 1,
                        size: cubeSize,
                        positionX: x,
                        positionY: y,
                        isLast: idx === cubesTotal - 1,
                        isInverted,
                        isRubik,
                        color,
                    }}/>
                ))}
            </group>
        </group>
    )
});

type Optional<T extends object> = {
    [K in keyof T]?: T[K];
}

interface RubikPenroseTriangleProps {
    geometry?: Optional<GeometryConfig>,
    material?: Optional<MaterialConfig>,
    light?: Optional<LightConfig>,
    isRubik: boolean,
    setRotation?: (value: NumberLike) => void,
}

const RubikPenroseTriangle = observer(({
    geometry = {},
    material = {},
    light = {},
    isRubik,
    setRotation,
}: RubikPenroseTriangleProps
) => {
    const { cubesInSide,
            gapRatio,
            diameter,
            rotation,
            rotationSpeed,
            isRotating,
            isInverted } = { ...defaultValues.geometry, ...geometry }

    const { color } = { ...defaultValues.material, ...material }

    const { elevation,
            rotation: lightRotation,
            binding,
            brightness,
            intensity } = { ...defaultValues.light, ...light }

    const parentRef = useRef<HTMLDivElement>(null)

    const { width,
            height } = useElementSizes(parentRef)

    const zoom = Math.min(width, height) * zoomCoefficient

    const [useAutoRotation, geometryRotation, lightPosition] = useTriangleRotation({
        setRotation,
        rotation,
        rotationSpeed,
        isRotating,
        lightRotation,
        binding,
    })

    return (
        <div style={{ height: '100%', width: '100%' }} ref={ parentRef }>
            <Canvas style={{ height: '100%', width: '100%' }}>
                <OrthographicCamera makeDefault zoom={ zoom } position={ [0, 0, 100] }/>
                <ambientLight intensity={ brightness }/>
                <directionalLight
                    intensity={ intensity * (isRubik ? RUBIK_LIGHT_SCALE : 1) }
                    position={ [...lightPosition, elevation] }
                />

                <RubikTriangle {...{
                    cubesInSide,
                    gapRatio,
                    diameter,
                    isInverted,
                    rotation: geometryRotation,
                    isRubik,
                    color,
                    useAutoRotation,
                }}/>
            </Canvas>
        </div>
    )
})

export default RubikPenroseTriangle
