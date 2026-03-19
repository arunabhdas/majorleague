// ============================================================
// game.js — Game State, Logic, Visitor AI for Major League
// ============================================================

const Game = (() => {
  const BUILDINGS = {
    path:          { name: 'Path',           cost: 10,   revenue: 0,  attractiveness: 0,   satisfaction: 0 },
    tree:          { name: 'Tree',           cost: 25,   revenue: 0,  attractiveness: 0.5, satisfaction: 0.5 },
    fountain:      { name: 'Fountain',       cost: 75,   revenue: 0,  attractiveness: 1.5, satisfaction: 1 },
    foodStall:     { name: 'Food Stall',     cost: 150,  revenue: 15, attractiveness: 1,   satisfaction: 2 },
    bumperCars:    { name: 'Bumper Cars',    cost: 250,  revenue: 25, attractiveness: 2,   satisfaction: 2.5 },
    carousel:      { name: 'Carousel',       cost: 300,  revenue: 30, attractiveness: 3,   satisfaction: 3 },
    ferrisWheel:   { name: 'Ferris Wheel',   cost: 400,  revenue: 40, attractiveness: 4,   satisfaction: 4 },
    rollerCoaster: { name: 'Roller Coaster', cost: 500,  revenue: 50, attractiveness: 5,   satisfaction: 5 },
  };

  const MAX_TURNS = 12;
  const COLS = Renderer.MAP_COLS;
  const ROWS = Renderer.MAP_ROWS;

  function createInitialState() {
    // Initialize grid
    const grid = [];
    for (let row = 0; row < ROWS; row++) {
      grid[row] = [];
      for (let col = 0; col < COLS; col++) {
        grid[row][col] = { terrain: 'grass', building: null };
      }
    }

    // Mark entrance tiles (top center — rows 0, cols 9 and 10)
    grid[0][9].terrain = 'entrance';
    grid[0][10].terrain = 'entrance';
    // Provide initial paths leading from entrance
    grid[0][9].building = 'path';
    grid[0][9].terrain = 'path';
    grid[0][10].building = 'path';
    grid[0][10].terrain = 'path';
    grid[1][9].building = 'path';
    grid[1][9].terrain = 'path';
    grid[1][10].building = 'path';
    grid[1][10].terrain = 'path';

    return {
      phase: 'title',       // 'title' | 'build' | 'simulate' | 'summary' | 'gameover'
      currentPlayer: 0,     // 0 or 1
      turn: 1,
      maxTurns: MAX_TURNS,
      passed: [false, false], // track if each player has passed this turn
      players: [
        { name: 'Player 1', color: '#4488ff', money: 2000, turnRevenue: 0, totalRevenue: 0, turnVisitors: 0, totalVisitors: 0, satisfaction: 0, satisfactionSum: 0, satisfactionCount: 0 },
        { name: 'Player 2', color: '#ff4444', money: 2000, turnRevenue: 0, totalRevenue: 0, turnVisitors: 0, totalVisitors: 0, satisfaction: 0, satisfactionSum: 0, satisfactionCount: 0 },
      ],
      grid: grid,
      visitors: [],
      floatingTexts: [],
      selectedBuilding: null,
      demolishMode: false,
      hoverCol: -1,
      hoverRow: -1,
      simProgress: 0,
      simTime: 0,
      simDuration: 6000, // 6 seconds of simulation

      canPlaceAt(col, row) {
        return canPlaceBuilding(this, col, row, this.currentPlayer);
      }
    };
  }

  function getOwner(col) {
    return col < 10 ? 0 : 1;
  }

  function canPlaceBuilding(state, col, row, playerIndex) {
    if (!Renderer.isValidTile(col, row)) return false;
    const tile = state.grid[row][col];

    // Can't place on entrance tiles (the pre-placed path)
    if (row === 0 && (col === 9 || col === 10)) return false;
    if (row === 1 && (col === 9 || col === 10)) return false;

    // Must be in player's territory
    if (getOwner(col) !== playerIndex) return false;

    // Tile must be empty
    if (tile.building) return false;

    // Player must afford it
    if (state.selectedBuilding) {
      const cost = BUILDINGS[state.selectedBuilding].cost;
      if (state.players[playerIndex].money < cost) return false;
    }

    return true;
  }

  function placeBuilding(state, col, row) {
    const player = state.currentPlayer;
    const type = state.selectedBuilding;
    if (!type) return false;
    if (!canPlaceBuilding(state, col, row, player)) return false;

    const cost = BUILDINGS[type].cost;
    state.players[player].money -= cost;
    state.grid[row][col].building = type;
    if (type === 'path') {
      state.grid[row][col].terrain = 'path';
    }

    // Floating cost text
    const screen = Renderer.toScreen(col, row);
    state.floatingTexts.push({
      text: `-$${cost}`,
      x: screen.x,
      y: screen.y - 30,
      alpha: 1.0,
      vy: -0.5
    });

    // Reset pass for this player (they made a move)
    state.passed[player] = false;

    // Switch player
    switchPlayer(state);
    return true;
  }

  function demolishBuilding(state, col, row) {
    const player = state.currentPlayer;
    if (!Renderer.isValidTile(col, row)) return false;
    if (getOwner(col) !== player) return false;

    const tile = state.grid[row][col];
    if (!tile.building) return false;

    // Can't demolish entrance paths
    if (row <= 1 && (col === 9 || col === 10)) return false;

    const type = tile.building;
    const refund = Math.floor(BUILDINGS[type].cost * 0.5);
    state.players[player].money += refund;
    tile.building = null;
    if (type === 'path') {
      tile.terrain = 'grass';
    }

    const screen = Renderer.toScreen(col, row);
    state.floatingTexts.push({
      text: `+$${refund}`,
      x: screen.x,
      y: screen.y - 30,
      alpha: 1.0,
      vy: -0.5
    });

    switchPlayer(state);
    return true;
  }

  function switchPlayer(state) {
    state.currentPlayer = 1 - state.currentPlayer;

    // If the next player has already passed, check if both passed
    if (state.passed[0] && state.passed[1]) {
      startSimulation(state);
    }
  }

  function passPlayer(state) {
    state.passed[state.currentPlayer] = true;

    if (state.passed[0] && state.passed[1]) {
      startSimulation(state);
    } else {
      state.currentPlayer = 1 - state.currentPlayer;
    }
  }

  // ── BFS Pathfinding ──

  function bfs(state, startCol, startRow) {
    const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity));
    const prev = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const queue = [{ col: startCol, row: startRow }];
    visited[startRow][startCol] = true;
    dist[startRow][startCol] = 0;

    const dirs = [
      { dc: 0, dr: -1 }, { dc: 0, dr: 1 },
      { dc: -1, dr: 0 }, { dc: 1, dr: 0 }
    ];

    while (queue.length > 0) {
      const { col, row } = queue.shift();
      for (const d of dirs) {
        const nc = col + d.dc;
        const nr = row + d.dr;
        if (!Renderer.isValidTile(nc, nr)) continue;
        if (visited[nr][nc]) continue;

        const tile = state.grid[nr][nc];
        // Can walk on paths, entrance tiles, and tiles adjacent to rides (to visit them)
        if (tile.terrain === 'path' || tile.terrain === 'entrance' || tile.building === 'path') {
          visited[nr][nc] = true;
          dist[nr][nc] = dist[row][col] + 1;
          prev[nr][nc] = { col, row };
          queue.push({ col: nc, row: nr });
        }
      }
    }

    return { visited, dist, prev };
  }

  function findReachableRides(state, bfsResult) {
    const rides = [];
    const dirs = [
      { dc: 0, dr: -1 }, { dc: 0, dr: 1 },
      { dc: -1, dr: 0 }, { dc: 1, dr: 0 }
    ];

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const tile = state.grid[row][col];
        if (tile.building && tile.building !== 'path' && tile.building !== 'tree' && tile.building !== 'fountain') {
          // Check if any adjacent path tile is reachable
          for (const d of dirs) {
            const nc = col + d.dc;
            const nr = row + d.dr;
            if (Renderer.isValidTile(nc, nr) && bfsResult.visited[nr][nc]) {
              const bld = BUILDINGS[tile.building];
              rides.push({
                col, row, type: tile.building,
                adjacentCol: nc, adjacentRow: nr,
                dist: bfsResult.dist[nr][nc],
                revenue: bld.revenue,
                attractiveness: bld.attractiveness,
                owner: getOwner(col)
              });
              break; // Only count once per ride
            }
          }
        }
      }
    }

    return rides;
  }

  function reconstructPath(bfsResult, targetCol, targetRow) {
    const path = [];
    let cur = { col: targetCol, row: targetRow };
    while (cur) {
      path.unshift(cur);
      cur = bfsResult.prev[cur.row][cur.col];
    }
    return path;
  }

  // ── Simulation ──

  function calculateAttractiveness(state, playerIndex) {
    let total = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (getOwner(col) !== playerIndex) continue;
        const tile = state.grid[row][col];
        if (tile.building && BUILDINGS[tile.building]) {
          total += BUILDINGS[tile.building].attractiveness;
        }
      }
    }
    return total;
  }

  function startSimulation(state) {
    state.phase = 'simulate';
    state.simTime = 0;
    state.simProgress = 0;
    state.visitors = [];

    // Calculate attractiveness for each side
    const attr0 = calculateAttractiveness(state, 0);
    const attr1 = calculateAttractiveness(state, 1);
    const totalAttr = attr0 + attr1;

    // Number of visitors scales with total park attractiveness
    const baseVisitors = 8;
    const bonusVisitors = Math.floor(totalAttr * 1.5);
    const numVisitors = Math.min(baseVisitors + bonusVisitors, 40);

    // BFS from entrance
    const bfsFrom9 = bfs(state, 9, 0);
    const bfsFrom10 = bfs(state, 10, 0);

    // Find all reachable rides
    const rides9 = findReachableRides(state, bfsFrom9);
    const rides10 = findReachableRides(state, bfsFrom10);
    const allRides = [...rides9, ...rides10];

    // Remove duplicates (rides reachable from both entrance tiles)
    const rideMap = new Map();
    for (const r of allRides) {
      const key = `${r.col},${r.row}`;
      if (!rideMap.has(key) || r.dist < rideMap.get(key).dist) {
        rideMap.set(key, r);
      }
    }
    const uniqueRides = Array.from(rideMap.values());

    // Sort rides by attractiveness (visitors prefer better rides)
    uniqueRides.sort((a, b) => b.attractiveness - a.attractiveness);

    // Create visitors with routes
    for (let i = 0; i < numVisitors; i++) {
      // Choose entrance tile
      const startCol = Math.random() < 0.5 ? 9 : 10;
      const bfsResult = startCol === 9 ? bfsFrom9 : bfsFrom10;

      // Visitor decides which side based on attractiveness (with randomness)
      let preferredSide;
      if (totalAttr === 0) {
        preferredSide = Math.random() < 0.5 ? 0 : 1;
      } else {
        const p0 = (attr0 + 1) / (totalAttr + 2); // smoothed probability
        preferredSide = Math.random() < p0 ? 0 : 1;
      }

      // Pick a ride to visit (prefer rides on preferred side, but can cross)
      let targetRide = null;
      const sideRides = uniqueRides.filter(r => r.owner === preferredSide);
      const otherRides = uniqueRides.filter(r => r.owner !== preferredSide);

      if (sideRides.length > 0) {
        // Weighted random by attractiveness
        const weights = sideRides.map(r => r.attractiveness);
        const totalW = weights.reduce((a, b) => a + b, 0);
        let rand = Math.random() * totalW;
        for (let j = 0; j < sideRides.length; j++) {
          rand -= weights[j];
          if (rand <= 0) { targetRide = sideRides[j]; break; }
        }
        if (!targetRide) targetRide = sideRides[0];
      } else if (otherRides.length > 0) {
        targetRide = otherRides[Math.floor(Math.random() * otherRides.length)];
      }

      // Build path for this visitor
      let waypoints = [];
      if (targetRide) {
        const path = reconstructPath(bfsResult, targetRide.adjacentCol, targetRide.adjacentRow);
        for (const p of path) {
          const screen = Renderer.toScreen(p.col, p.row);
          waypoints.push({ x: screen.x, y: screen.y });
        }
      }

      // Stagger start times
      const startScreen = Renderer.toScreen(startCol, 0);
      state.visitors.push({
        x: startCol,
        y: 0,
        screenX: startScreen.x + (Math.random() - 0.5) * 10,
        screenY: startScreen.y + (Math.random() - 0.5) * 6,
        waypoints: waypoints,
        waypointIndex: 0,
        speed: 0.06 + Math.random() * 0.03, // pixels per ms
        delay: i * 150 + Math.random() * 100, // staggered spawn
        arrived: false,
        targetRide: targetRide,
        happy: targetRide !== null,
        active: false
      });
    }

    // Reset turn revenue/visitors
    state.players[0].turnRevenue = 0;
    state.players[0].turnVisitors = 0;
    state.players[1].turnRevenue = 0;
    state.players[1].turnVisitors = 0;
  }

  function updateSimulation(state, dt) {
    if (state.phase !== 'simulate') return;

    state.simTime += dt;
    state.simProgress = Math.min(state.simTime / state.simDuration, 1.0);

    for (const v of state.visitors) {
      if (v.arrived) continue;

      // Check delay
      if (state.simTime < v.delay) continue;
      v.active = true;

      if (v.waypoints.length === 0 || v.waypointIndex >= v.waypoints.length) {
        v.arrived = true;
        // Credit revenue if they reached a ride
        if (v.targetRide) {
          const owner = v.targetRide.owner;
          const revenue = v.targetRide.revenue;
          state.players[owner].turnRevenue += revenue;
          state.players[owner].turnVisitors += 1;

          // Floating text
          const screen = Renderer.toScreen(v.targetRide.col, v.targetRide.row);
          state.floatingTexts.push({
            text: `+$${revenue}`,
            x: screen.x + (Math.random() - 0.5) * 20,
            y: screen.y - 40,
            alpha: 1.0,
            vy: -0.3
          });
        }
        continue;
      }

      // Move toward next waypoint
      const target = v.waypoints[v.waypointIndex];
      const dx = target.x - v.screenX;
      const dy = target.y - v.screenY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 2) {
        v.waypointIndex++;
      } else {
        const move = v.speed * dt;
        v.screenX += (dx / dist) * move;
        v.screenY += (dy / dist) * move;
      }
    }

    // Update floating texts
    for (const t of state.floatingTexts) {
      t.y += t.vy * dt * 0.05;
      t.alpha -= 0.0008 * dt;
    }
    state.floatingTexts = state.floatingTexts.filter(t => t.alpha > 0);

    // Check if simulation is done
    if (state.simTime >= state.simDuration) {
      endSimulation(state);
    }
  }

  function endSimulation(state) {
    // Apply revenue to money
    for (let p = 0; p < 2; p++) {
      state.players[p].money += state.players[p].turnRevenue;
      state.players[p].totalRevenue += state.players[p].turnRevenue;
      state.players[p].totalVisitors += state.players[p].turnVisitors;

      // Calculate satisfaction (based on revenue and visitor count)
      const attr = calculateAttractiveness(state, p);
      const sat = state.players[p].turnVisitors > 0
        ? Math.min(100, Math.round((attr * 10 + state.players[p].turnVisitors * 3)))
        : 0;
      state.players[p].satisfaction = sat;
      state.players[p].satisfactionSum += sat;
      state.players[p].satisfactionCount += 1;
    }

    state.visitors = [];
    state.floatingTexts = [];

    if (state.turn >= MAX_TURNS) {
      state.phase = 'gameover';
    } else {
      state.phase = 'summary';
    }
  }

  function advanceTurn(state) {
    state.turn += 1;
    state.currentPlayer = 0;
    state.passed = [false, false];
    state.selectedBuilding = null;
    state.demolishMode = false;
    state.phase = 'build';
  }

  function getWinner(state) {
    const p0 = state.players[0];
    const p1 = state.players[1];

    if (p0.totalRevenue > p1.totalRevenue) return 0;
    if (p1.totalRevenue > p0.totalRevenue) return 1;

    // Tiebreaker: satisfaction
    const sat0 = p0.satisfactionCount > 0 ? p0.satisfactionSum / p0.satisfactionCount : 0;
    const sat1 = p1.satisfactionCount > 0 ? p1.satisfactionSum / p1.satisfactionCount : 0;
    if (sat0 > sat1) return 0;
    if (sat1 > sat0) return 1;

    return -1; // True tie
  }

  return {
    BUILDINGS, MAX_TURNS,
    createInitialState, getOwner,
    canPlaceBuilding, placeBuilding, demolishBuilding,
    passPlayer, updateSimulation, advanceTurn, getWinner
  };
})();
