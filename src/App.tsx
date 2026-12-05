import styled,
       { ThemeProvider } from 'styled-components'
import { Box } from '@mui/material'
import { usePenroseTriangle,
         observer } from 'react-penrose-triangle'

import MenuController from 'components/MenuController'
import TriangleContainer from 'components/TriangleContainer'
import RubikPenroseTriangle from 'components/RubikPenroseTriangle'
import GlobalStyles from 'styles/global'

import { useResponsiveBackground } from 'util/hooks'

import { uiStoreInstance } from 'store/ui'

import backgroundImageUrl from '/house-of-stairs.jpg'

const CUBES_IN_SIDE = 4

const Background = styled<any,{ $isLandscape: boolean }>(Box)(({ $isLandscape }) => ({
    width: '100vw',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',

    '&::before': {
        content: '""',
        position: 'absolute',
        width: $isLandscape ? '100vw' : '100vh',
        height: $isLandscape ? '100vh' : '100vw',
        backgroundImage: `url('${ backgroundImageUrl }')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        transform: $isLandscape ? undefined : 'rotate(270deg)',
    }
}));


const App = observer(() => {
    const isLandscape = useResponsiveBackground();
    // The triangle stays upright so the logo colour arrangement (white top,
    // red right, blue left) always matches the screen; manual rotation
    // remains available from the geometry menu
    const { props,
            config,
            geometry,
            material,
            light } = usePenroseTriangle({ geometry: { cubesInSide: CUBES_IN_SIDE, isRotating: false } });

    return (
        <ThemeProvider theme={ uiStoreInstance.theme }>
            <GlobalStyles/>
            <Background $isLandscape={ isLandscape }>

                <TriangleContainer {...{ config }}>
                    <RubikPenroseTriangle {...{ ...props, isRubik: uiStoreInstance.isRubikStyle }}/>
                </TriangleContainer>

                <MenuController {...{ geometry, material, light }}/>

            </Background>
        </ThemeProvider>
    )
});

export default App
