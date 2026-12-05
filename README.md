# react-penrose-triangle GUI
Hi there! 👋 This is the [GUI](https://SunitySancti.github.io/penrose-triangle) for my react-penrose-triangle package.

# Rubik's cube mode
Each cube of the triangle is now a full **3×3×3 Rubik's cube** driven by a port of the move engine of [joews/rubik-js](https://github.com/joews/rubik-js), rendered inside the [react-penrose-triangle](https://github.com/SunitySancti/react-penrose-triangle) scene:

- 27 cubies per cube in the flat colours of the logo — white, red and blue only — with each colour on two opposite faces (white, red and blue pairs), so a scrambled cube never shows a colour absent from the logo.
- Layer turns are performed with the same mechanism as rubik.js (pivot rotation, move queue, `rubikPosition` tracking).
- The triangle is made of **4 cubes per side** by default (`cubesInSide: 4`), still adjustable through the geometry menu.
- **Endless shuffle & solve** (on by default): every cube shuffles simultaneously and never stops, while exactly **one cube at a time** resolves itself — the solved cube travels around the triangle forever. Uncheck it to freeze the whole sculpture (in-flight cubes settle first).
- Click any cube to make it twirl a full turn around its own axis.
- The classic single-colour material remains available via the *Rubik stickers* toggle in the material menu.

# Package itself
Check the links below to inspect the package. 
[NPM PAGE](https://www.npmjs.com/package/react-penrose-triangle)  |  [ GITHUB PAGE](https://github.com/SunitySancti/react-penrose-triangle)