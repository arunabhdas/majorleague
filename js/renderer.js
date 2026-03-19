// ============================================================
// renderer.js — Isometric Rendering Engine for Major League
// ============================================================

const Renderer = (() => {
  const TILE_W = 64;
  const TILE_H = 32;
  const MAP_COLS = 20;
  const MAP_ROWS = 16;

  // Offset to center the map on the canvas
  const OFFSET_X = 600;
  const OFFSET_Y = 80;

  // Convert grid coordinates to screen pixel position
  function toScreen(col, row) {
    return {
      x: (col - row) * (TILE_W / 2) + OFFSET_X,
      y: (col + row) * (TILE_H / 2) + OFFSET_Y
    };
  }

  // Convert screen pixel to grid coordinates
  function toGrid(sx, sy) {
    const x = sx - OFFSET_X;
    const y = sy - OFFSET_Y;
    const col = Math.floor((x / (TILE_W / 2) + y / (TILE_H / 2)) / 2);
    const row = Math.floor((y / (TILE_H / 2) - x / (TILE_W / 2)) / 2);
    return { col, row };
  }

  function isValidTile(col, row) {
    return col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS;
  }

  // Draw a flat isometric diamond
  function drawDiamond(ctx, sx, sy, color, strokeColor) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - TILE_H / 2);
    ctx.lineTo(sx + TILE_W / 2, sy);
    ctx.lineTo(sx, sy + TILE_H / 2);
    ctx.lineTo(sx - TILE_W / 2, sy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Grass color with subtle variation per tile
  function grassColor(col, row) {
    const hash = ((col * 7 + row * 13) % 17) / 17;
    const g = Math.floor(130 + hash * 25);
    return `rgb(60, ${g}, 50)`;
  }

  // Draw a single tile
  function drawTile(ctx, col, row, tile, owner) {
    const { x: sx, y: sy } = toScreen(col, row);

    if (tile.terrain === 'path') {
      drawDiamond(ctx, sx, sy, '#b8a472', '#9a8a5a');
      // Path markings
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(sx - 4, sy - 2, 8, 4);
    } else if (tile.terrain === 'entrance') {
      drawDiamond(ctx, sx, sy, '#d4af37', '#b8972e');
    } else {
      drawDiamond(ctx, sx, sy, grassColor(col, row), 'rgba(0,0,0,0.15)');
    }

    // Territory tint
    if (owner === 0) {
      drawDiamond(ctx, sx, sy, 'rgba(68,136,255,0.07)');
    } else if (owner === 1) {
      drawDiamond(ctx, sx, sy, 'rgba(255,68,68,0.07)');
    }
  }

  // Draw center divider line
  function drawDivider(ctx) {
    const top = toScreen(10, 0);
    const bot = toScreen(10, MAP_ROWS - 1);
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(top.x - TILE_W / 2, top.y);
    ctx.lineTo(bot.x - TILE_W / 2, bot.y);
    ctx.stroke();
    ctx.restore();
  }

  // ── Building Drawing Functions ──

  function drawBox(ctx, sx, sy, w, h, d, topColor, leftColor, rightColor) {
    // Top face
    ctx.beginPath();
    ctx.moveTo(sx, sy - d);
    ctx.lineTo(sx + w / 2, sy + h / 2 - d);
    ctx.lineTo(sx, sy + h - d);
    ctx.lineTo(sx - w / 2, sy + h / 2 - d);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();

    // Left face
    ctx.beginPath();
    ctx.moveTo(sx - w / 2, sy + h / 2 - d);
    ctx.lineTo(sx, sy + h - d);
    ctx.lineTo(sx, sy + h);
    ctx.lineTo(sx - w / 2, sy + h / 2);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();

    // Right face
    ctx.beginPath();
    ctx.moveTo(sx + w / 2, sy + h / 2 - d);
    ctx.lineTo(sx, sy + h - d);
    ctx.lineTo(sx, sy + h);
    ctx.lineTo(sx + w / 2, sy + h / 2);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();
  }

  function tint(baseColor, playerColor, amount) {
    return playerColor === '#4488ff'
      ? baseColor.replace(')', `, ${amount})`).replace('rgb', 'rgba')
      : baseColor;
  }

  function drawRollerCoaster(ctx, sx, sy, pColor) {
    // Base structure
    drawBox(ctx, sx, sy, 56, 28, 40, '#cc3333', '#aa2222', '#991111');

    // Track supports
    ctx.strokeStyle = '#dd4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    // Left support
    ctx.moveTo(sx - 20, sy - 10);
    ctx.lineTo(sx - 18, sy - 42);
    // Track arch
    ctx.quadraticCurveTo(sx, sy - 65, sx + 18, sy - 42);
    ctx.lineTo(sx + 20, sy - 10);
    ctx.stroke();

    // Second arch (smaller)
    ctx.strokeStyle = '#ee5555';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy - 12);
    ctx.lineTo(sx - 6, sy - 32);
    ctx.quadraticCurveTo(sx, sy - 48, sx + 6, sy - 32);
    ctx.lineTo(sx + 8, sy - 12);
    ctx.stroke();

    // Cart
    ctx.fillStyle = '#ffdd44';
    ctx.fillRect(sx - 6, sy - 46, 12, 6);
    ctx.fillStyle = '#ff8800';
    ctx.fillRect(sx - 4, sy - 50, 3, 4);
    ctx.fillRect(sx + 1, sy - 50, 3, 4);

    // Cross braces
    ctx.strokeStyle = 'rgba(255,100,100,0.4)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const t = (i + 1) / 4;
      const lx = sx - 20 + 2 * t;
      const ly = sy - 10 - 32 * t;
      const rx = sx + 20 - 2 * t;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ly);
      ctx.stroke();
    }

    // Player flag
    ctx.fillStyle = pColor;
    ctx.fillRect(sx - 1, sy - 68, 2, 12);
    ctx.beginPath();
    ctx.moveTo(sx + 1, sy - 68);
    ctx.lineTo(sx + 10, sy - 64);
    ctx.lineTo(sx + 1, sy - 60);
    ctx.fillStyle = pColor;
    ctx.fill();
  }

  function drawFerrisWheel(ctx, sx, sy, pColor) {
    drawBox(ctx, sx, sy, 50, 26, 14, '#667799', '#556688', '#445577');

    const cx = sx;
    const cy = sy - 38;
    const r = 24;

    // Support legs
    ctx.strokeStyle = '#8899aa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 14);
    ctx.lineTo(cx, cy);
    ctx.lineTo(sx + 12, sy - 14);
    ctx.stroke();

    // Wheel rim
    ctx.strokeStyle = '#aabbcc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner rim
    ctx.strokeStyle = 'rgba(170,187,204,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes and gondolas
    const time = Date.now() / 3000;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + time;
      const ex = cx + Math.cos(angle) * r;
      const ey = cy + Math.sin(angle) * r;

      ctx.strokeStyle = 'rgba(170,187,204,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Gondola
      const colors = ['#ff6666', '#66aaff', '#66dd66', '#ffaa44', '#dd66dd', '#44dddd', '#ffdd44', '#ff88aa'];
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(ex, ey, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = pColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCarousel(ctx, sx, sy, pColor) {
    // Base platform
    drawBox(ctx, sx, sy, 52, 26, 6, '#ddbb88', '#ccaa77', '#bb9966');

    // Center pole
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 36);
    ctx.stroke();

    // Canopy — striped cone
    const time = Date.now() / 2000;
    for (let i = 0; i < 12; i++) {
      const a1 = (i / 12) * Math.PI * 2 + time * 0.3;
      const a2 = ((i + 1) / 12) * Math.PI * 2 + time * 0.3;
      const r = 24;
      const baseY = sy - 18;
      const topY = sy - 36;

      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.lineTo(sx + Math.cos(a1) * r, baseY + Math.sin(a1) * (r * 0.4));
      ctx.lineTo(sx + Math.cos(a2) * r, baseY + Math.sin(a2) * (r * 0.4));
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#ee4444' : '#ffffff';
      ctx.fill();
    }

    // Top ornament
    ctx.fillStyle = pColor;
    ctx.beginPath();
    ctx.arc(sx, sy - 38, 3, 0, Math.PI * 2);
    ctx.fill();

    // Horses (small colored dots around the edge)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + time * 0.5;
      const hx = sx + Math.cos(angle) * 16;
      const hy = sy - 8 + Math.sin(angle) * 7;
      ctx.fillStyle = ['#ff8844', '#44aaff', '#ffdd00', '#ff44aa', '#44ffaa', '#aa44ff'][i];
      ctx.fillRect(hx - 2, hy - 4, 4, 6);
      // Pole
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 4);
      ctx.lineTo(hx, hy - 14);
      ctx.stroke();
    }
  }

  function drawBumperCars(ctx, sx, sy, pColor) {
    drawBox(ctx, sx, sy, 52, 26, 16, '#5566aa', '#4455aa', '#334499');

    // Roof with electric grid pattern
    ctx.strokeStyle = 'rgba(255,255,100,0.3)';
    ctx.lineWidth = 0.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx - 22, sy - 16 + i * 4);
      ctx.lineTo(sx + 22, sy - 16 + i * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx + i * 8, sy - 28);
      ctx.lineTo(sx + i * 8, sy - 8);
      ctx.stroke();
    }

    // Bumper cars on roof
    const cars = [
      { dx: -10, dy: -18, color: '#ff4444' },
      { dx: 8, dy: -14, color: '#44ff44' },
      { dx: -4, dy: -22, color: '#ffaa00' },
    ];
    for (const car of cars) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.ellipse(sx + car.dx, sy + car.dy, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Sign
    ctx.fillStyle = pColor;
    ctx.fillRect(sx - 8, sy - 32, 16, 4);
  }

  function drawFoodStall(ctx, sx, sy, pColor) {
    drawBox(ctx, sx, sy, 40, 20, 18, '#ffaa44', '#ee9933', '#dd8822');

    // Awning stripes
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ee3333' : '#ffffff';
      const aw = 44;
      const segW = aw / 5;
      ctx.beginPath();
      const lx = sx - aw / 2 + i * segW;
      ctx.moveTo(lx, sy - 18);
      ctx.lineTo(lx + segW, sy - 18);
      ctx.lineTo(lx + segW, sy - 12);
      ctx.lineTo(lx, sy - 12);
      ctx.fill();
    }

    // Scalloped edge
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(sx - 18 + i * 6, sy - 12, 3, 0, Math.PI);
      ctx.fill();
    }

    // Counter top detail
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(sx - 16, sy - 3, 32, 2);

    // Player dot
    ctx.fillStyle = pColor;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFountain(ctx, sx, sy) {
    // Base basin
    ctx.fillStyle = 'rgba(60,126,207,0.4)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8899aa';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner water
    ctx.fillStyle = 'rgba(80,160,240,0.5)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water spout
    const time = Date.now() / 500;
    ctx.strokeStyle = 'rgba(150,200,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 20 - Math.sin(time) * 3);
    ctx.stroke();

    // Droplets
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + time * 0.7;
      const dr = 6 + Math.sin(time + i) * 2;
      ctx.fillStyle = 'rgba(150,200,255,0.5)';
      ctx.beginPath();
      ctx.arc(sx + Math.cos(angle) * dr, sy - 14 + Math.sin(angle) * 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(ctx, sx, sy) {
    // Trunk
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(sx - 2, sy - 18, 4, 14);

    // Canopy (overlapping circles)
    const greens = ['#2d8a4e', '#35a05a', '#28773f'];
    const positions = [
      { dx: 0, dy: -24, r: 10 },
      { dx: -7, dy: -20, r: 8 },
      { dx: 7, dy: -20, r: 8 },
    ];
    for (let i = 0; i < positions.length; i++) {
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.arc(sx + positions[i].dx, sy + positions[i].dy, positions[i].r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBuilding(ctx, col, row, buildingType, pColor) {
    const { x: sx, y: sy } = toScreen(col, row);
    switch (buildingType) {
      case 'rollerCoaster': drawRollerCoaster(ctx, sx, sy, pColor); break;
      case 'ferrisWheel':   drawFerrisWheel(ctx, sx, sy, pColor); break;
      case 'carousel':      drawCarousel(ctx, sx, sy, pColor); break;
      case 'bumperCars':    drawBumperCars(ctx, sx, sy, pColor); break;
      case 'foodStall':     drawFoodStall(ctx, sx, sy, pColor); break;
      case 'fountain':      drawFountain(ctx, sx, sy); break;
      case 'tree':          drawTree(ctx, sx, sy); break;
    }
  }

  // Draw a visitor
  function drawVisitor(ctx, screenX, screenY, happy) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 2, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = happy ? '#44dd88' : '#dddd44';
    ctx.beginPath();
    ctx.moveTo(screenX - 3, screenY);
    ctx.lineTo(screenX, screenY - 4);
    ctx.lineTo(screenX + 3, screenY);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#ffcc88';
    ctx.beginPath();
    ctx.arc(screenX, screenY - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw the hover highlight
  function drawHoverHighlight(ctx, col, row) {
    if (!isValidTile(col, row)) return;
    const { x: sx, y: sy } = toScreen(col, row);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,0,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - TILE_H / 2);
    ctx.lineTo(sx + TILE_W / 2, sy);
    ctx.lineTo(sx, sy + TILE_H / 2);
    ctx.lineTo(sx - TILE_W / 2, sy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Draw ghost preview of building placement
  function drawBuildingGhost(ctx, col, row, buildingType, valid) {
    if (!isValidTile(col, row)) return;
    ctx.save();
    ctx.globalAlpha = 0.5;
    const { x: sx, y: sy } = toScreen(col, row);

    // Colored diamond
    drawDiamond(ctx, sx, sy, valid ? 'rgba(0,255,0,0.3)' : 'rgba(255,0,0,0.3)');

    if (buildingType !== 'path') {
      drawBuilding(ctx, col, row, buildingType, valid ? '#44ff44' : '#ff4444');
    }

    ctx.restore();
  }

  // Draw floating revenue text
  function drawFloatingText(ctx, texts) {
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const t of texts) {
      ctx.fillStyle = `rgba(255,215,0,${t.alpha})`;
      ctx.fillText(t.text, t.x, t.y);
    }
  }

  // Entrance marker
  function drawEntrance(ctx) {
    const { x: sx, y: sy } = toScreen(9, 0);
    const { x: sx2 } = toScreen(10, 0);
    const cx = (sx + sx2) / 2;

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ENTRANCE', cx, sy - TILE_H / 2 - 18);

    // Arrow
    ctx.beginPath();
    ctx.moveTo(cx, sy - TILE_H / 2 - 14);
    ctx.lineTo(cx - 6, sy - TILE_H / 2 - 8);
    ctx.lineTo(cx + 6, sy - TILE_H / 2 - 8);
    ctx.closePath();
    ctx.fill();
  }

  // Main render function
  function render(ctx, state) {
    ctx.clearRect(0, 0, 1200, 800);

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 800);
    grad.addColorStop(0, '#1a1a2e');
    grad.addColorStop(1, '#16213e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 800);

    // Draw tiles and buildings in depth order (painter's algorithm)
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const tile = state.grid[row][col];
        const owner = col < 10 ? 0 : 1;
        drawTile(ctx, col, row, tile, owner);

        if (tile.building) {
          drawBuilding(ctx, col, row, tile.building, state.players[owner].color);
        }
      }
    }

    // Divider
    drawDivider(ctx);

    // Entrance
    drawEntrance(ctx);

    // Visitors
    for (const v of state.visitors) {
      drawVisitor(ctx, v.screenX, v.screenY, v.happy);
    }

    // Hover highlight and ghost
    if (state.phase === 'build' && state.hoverCol !== undefined) {
      drawHoverHighlight(ctx, state.hoverCol, state.hoverRow);
      if (state.selectedBuilding) {
        const valid = state.canPlaceAt(state.hoverCol, state.hoverRow);
        drawBuildingGhost(ctx, state.hoverCol, state.hoverRow, state.selectedBuilding, valid);
      }
    }

    // Floating texts
    if (state.floatingTexts && state.floatingTexts.length > 0) {
      drawFloatingText(ctx, state.floatingTexts);
    }

    // Simulation progress bar
    if (state.phase === 'simulate') {
      const progress = state.simProgress || 0;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(450, 760, 300, 20);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(452, 762, 296 * progress, 16);
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Simulating...', 600, 775);
    }
  }

  return {
    TILE_W, TILE_H, MAP_COLS, MAP_ROWS, OFFSET_X, OFFSET_Y,
    toScreen, toGrid, isValidTile, render
  };
})();
