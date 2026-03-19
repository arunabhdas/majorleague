// ============================================================
// main.js — Game Loop, Input Handling, Phase Machine
// ============================================================

(function () {
  let canvas, ctx;
  let state;
  let lastTime = 0;

  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    state = Game.createInitialState();
    UI.init();
    UI.showOverlay('title');

    // Mouse events
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onMouseClick);
    canvas.addEventListener('contextmenu', onRightClick);

    // Keyboard events
    document.addEventListener('keydown', onKeyDown);

    // UI callbacks
    window.onBuildSelect = onBuildSelect;
    window.onPassClick = onPassClick;
    window.onDemolishClick = onDemolishClick;
    window.onStartClick = onStartClick;
    window.onContinueClick = onContinueClick;
    window.onNewGameClick = onNewGameClick;

    requestAnimationFrame(gameLoop);
  }

  function gameLoop(timestamp) {
    const dt = timestamp - lastTime;
    lastTime = timestamp;

    // Clamp dt to avoid huge jumps
    const clampedDt = Math.min(dt, 50);

    if (state.phase === 'simulate') {
      Game.updateSimulation(state, clampedDt);

      // Check if simulation ended
      if (state.phase === 'summary') {
        UI.showTurnSummary(state);
      } else if (state.phase === 'gameover') {
        UI.showGameOver(state);
      }
    }

    // Update floating texts even outside simulation
    if (state.phase === 'build') {
      for (const t of state.floatingTexts) {
        t.y += t.vy * clampedDt * 0.05;
        t.alpha -= 0.002 * clampedDt;
      }
      state.floatingTexts = state.floatingTexts.filter(t => t.alpha > 0);
    }

    // Render
    if (state.phase !== 'title') {
      Renderer.render(ctx, state);
    }

    // Update UI
    UI.updatePanels(state);
    UI.updateBuildMenu(state);

    requestAnimationFrame(gameLoop);
  }

  // ── Input Handlers ──

  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function onMouseMove(e) {
    if (state.phase !== 'build') return;
    const pos = getCanvasPos(e);
    const grid = Renderer.toGrid(pos.x, pos.y);
    state.hoverCol = grid.col;
    state.hoverRow = grid.row;
  }

  function onMouseClick(e) {
    if (state.phase !== 'build') return;
    const pos = getCanvasPos(e);
    const grid = Renderer.toGrid(pos.x, pos.y);

    if (!Renderer.isValidTile(grid.col, grid.row)) return;

    if (state.demolishMode) {
      Game.demolishBuilding(state, grid.col, grid.row);
      state.demolishMode = false;
      return;
    }

    if (state.selectedBuilding) {
      Game.placeBuilding(state, grid.col, grid.row);
    }
  }

  function onRightClick(e) {
    e.preventDefault();
    state.selectedBuilding = null;
    state.demolishMode = false;
  }

  function onKeyDown(e) {
    if (state.phase !== 'build') return;

    const keyMap = {
      '1': 'path',
      '2': 'tree',
      '3': 'fountain',
      '4': 'foodStall',
      '5': 'bumperCars',
      '6': 'carousel',
      '7': 'ferrisWheel',
      '8': 'rollerCoaster',
    };

    if (keyMap[e.key]) {
      onBuildSelect(keyMap[e.key]);
    } else if (e.key === 'Escape') {
      state.selectedBuilding = null;
      state.demolishMode = false;
    } else if (e.key === 'p' || e.key === 'P') {
      onPassClick();
    } else if (e.key === 'd' || e.key === 'D') {
      onDemolishClick();
    }
  }

  // ── UI Callbacks ──

  function onBuildSelect(type) {
    if (state.phase !== 'build') return;
    const cost = Game.BUILDINGS[type].cost;
    if (state.players[state.currentPlayer].money < cost) return;

    state.demolishMode = false;
    state.selectedBuilding = state.selectedBuilding === type ? null : type;
  }

  function onPassClick() {
    if (state.phase !== 'build') return;
    state.selectedBuilding = null;
    state.demolishMode = false;
    Game.passPlayer(state);

    if (state.phase === 'simulate') {
      UI.hideAllOverlays();
    }
  }

  function onDemolishClick() {
    if (state.phase !== 'build') return;
    state.selectedBuilding = null;
    state.demolishMode = !state.demolishMode;
  }

  function onStartClick() {
    state = Game.createInitialState();
    state.phase = 'build';
    UI.hideAllOverlays();
  }

  function onContinueClick() {
    Game.advanceTurn(state);
    UI.hideAllOverlays();
  }

  function onNewGameClick() {
    state = Game.createInitialState();
    state.phase = 'build';
    UI.hideAllOverlays();
  }

  window.addEventListener('load', init);
})();
