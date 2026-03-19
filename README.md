# Major League

A 2-player theme park simulation game with isometric projection, built with vanilla HTML5 Canvas and JavaScript.

## How to Play

Open `index.html` in any modern browser — no build tools or dependencies required.

### Game Overview

Two players compete to build the most profitable theme park. The map is split in half — Player 1 (blue) owns the left side, Player 2 (red) owns the right. Visitors enter from a shared gate at the top and choose which side to visit based on park attractiveness.

### Controls

- **Click** a building in the bottom menu (or press **1-8**) to select it
- **Click** a tile on your side of the map to place it
- **Right-click** or **Escape** to cancel placement
- **D** to toggle demolish mode (refunds 50%)
- **P** or click **Pass Turn** to end your build phase

### Turn Structure

1. **Build Phase**: Players alternate placing buildings until both pass
2. **Simulation Phase**: Visitors walk the park, ride rides, and generate revenue
3. After 12 turns, the player with the most total revenue wins

### Buildings

| Key | Building | Cost | Revenue/Visitor |
|-----|----------|------|-----------------|
| 1 | Path | $10 | — |
| 2 | Tree | $25 | — |
| 3 | Fountain | $75 | — |
| 4 | Food Stall | $150 | $15 |
| 5 | Bumper Cars | $250 | $25 |
| 6 | Carousel | $300 | $30 |
| 7 | Ferris Wheel | $400 | $40 |
| 8 | Roller Coaster | $500 | $50 |

### Strategy Tips

- Visitors need **paths** to reach rides — connect your entrance to your attractions
- Higher attractiveness draws more visitors to your side
- Trees and fountains are cheap ways to boost attractiveness
- Balance spending on expensive rides vs. covering more area with cheaper options
