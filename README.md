# react-penrose-triangle GUI
Hi there! 👋 This is the [GUI](https://SunitySancti.github.io/penrose-triangle) for my react-penrose-triangle package.

# Rubik's cube mode
The triangle now renders each of its cubes as a mini Rubik's cube, combining [react-penrose-triangle](https://github.com/SunitySancti/react-penrose-triangle) with the look & feel of [joews/rubik-js](https://github.com/joews/rubik-js):

- Each cube face displays the classic 3×3 sticker grid on a black plastic body, with the six rubik-js colours assigned like a real Rubik's cube (red/orange, white/yellow and green/blue on opposite faces).
- The triangle is made of **4 cubes per side** by default (`cubesInSide: 4`), still adjustable through the geometry menu.
- **Shuffle** scrambles the cubes with random quarter turns, one cube at a time around the triangle; **Solve** replays every move in reverse, also sequentially (both in the material menu).
- Click any cube to make it twirl a full turn around its own axis, like a rubik layer move — the impossible-triangle illusion snaps back into place.
- The classic single-colour material remains available via the *Rubik stickers* toggle in the material menu.

# Package itself
Check the links below to inspect the package. 
[NPM PAGE](https://www.npmjs.com/package/react-penrose-triangle)  |  [ GITHUB PAGE](https://github.com/SunitySancti/react-penrose-triangle)