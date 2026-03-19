// ============================================================
// ui.js — HUD Panels, Build Menu, Overlays for Major League
// ============================================================

const UI = (() => {
  let elements = {};

  function init() {
    elements = {
      panel1: document.getElementById('panel1'),
      panel2: document.getElementById('panel2'),
      p1Money: document.getElementById('p1Money'),
      p1Revenue: document.getElementById('p1Revenue'),
      p1Visitors: document.getElementById('p1Visitors'),
      p1Satisfaction: document.getElementById('p1Satisfaction'),
      p2Money: document.getElementById('p2Money'),
      p2Revenue: document.getElementById('p2Revenue'),
      p2Visitors: document.getElementById('p2Visitors'),
      p2Satisfaction: document.getElementById('p2Satisfaction'),
      turnNum: document.getElementById('turnNum'),
      phaseLabel: document.getElementById('phaseLabel'),
      buildMenu: document.getElementById('buildMenu'),
      passBtn: document.getElementById('passBtn'),
      demolishBtn: document.getElementById('demolishBtn'),
      titleScreen: document.getElementById('titleScreen'),
      startBtn: document.getElementById('startBtn'),
      turnSummary: document.getElementById('turnSummary'),
      summaryTitle: document.getElementById('summaryTitle'),
      continueBtn: document.getElementById('continueBtn'),
      gameOver: document.getElementById('gameOver'),
      newGameBtn: document.getElementById('newGameBtn'),
      winnerText: document.getElementById('winnerText'),
      // Summary stats
      sum1Revenue: document.getElementById('sum1Revenue'),
      sum1Visitors: document.getElementById('sum1Visitors'),
      sum1Satisfaction: document.getElementById('sum1Satisfaction'),
      sum1Money: document.getElementById('sum1Money'),
      sum2Revenue: document.getElementById('sum2Revenue'),
      sum2Visitors: document.getElementById('sum2Visitors'),
      sum2Satisfaction: document.getElementById('sum2Satisfaction'),
      sum2Money: document.getElementById('sum2Money'),
      // Final stats
      final1Revenue: document.getElementById('final1Revenue'),
      final1Visitors: document.getElementById('final1Visitors'),
      final1Satisfaction: document.getElementById('final1Satisfaction'),
      final2Revenue: document.getElementById('final2Revenue'),
      final2Visitors: document.getElementById('final2Visitors'),
      final2Satisfaction: document.getElementById('final2Satisfaction'),
    };

    // Build button listeners
    const buildBtns = document.querySelectorAll('.build-btn');
    buildBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.building;
        if (window.onBuildSelect) window.onBuildSelect(type);
      });
    });

    elements.passBtn.addEventListener('click', () => {
      if (window.onPassClick) window.onPassClick();
    });

    elements.demolishBtn.addEventListener('click', () => {
      if (window.onDemolishClick) window.onDemolishClick();
    });

    elements.startBtn.addEventListener('click', () => {
      if (window.onStartClick) window.onStartClick();
    });

    elements.continueBtn.addEventListener('click', () => {
      if (window.onContinueClick) window.onContinueClick();
    });

    elements.newGameBtn.addEventListener('click', () => {
      if (window.onNewGameClick) window.onNewGameClick();
    });
  }

  function updatePanels(state) {
    const p0 = state.players[0];
    const p1 = state.players[1];

    elements.p1Money.textContent = `$${p0.money}`;
    elements.p1Revenue.textContent = `$${p0.totalRevenue}`;
    elements.p1Visitors.textContent = p0.totalVisitors;
    elements.p1Satisfaction.textContent = `${p0.satisfaction}%`;

    elements.p2Money.textContent = `$${p1.money}`;
    elements.p2Revenue.textContent = `$${p1.totalRevenue}`;
    elements.p2Visitors.textContent = p1.totalVisitors;
    elements.p2Satisfaction.textContent = `${p1.satisfaction}%`;

    elements.turnNum.textContent = `Turn ${state.turn}/${state.maxTurns}`;

    // Active player highlight
    elements.panel1.classList.toggle('active', state.currentPlayer === 0 && state.phase === 'build');
    elements.panel2.classList.toggle('active', state.currentPlayer === 1 && state.phase === 'build');

    // Phase label
    if (state.phase === 'build') {
      elements.phaseLabel.textContent = `${state.players[state.currentPlayer].name}'s Turn`;
      elements.phaseLabel.style.color = state.players[state.currentPlayer].color;
    } else if (state.phase === 'simulate') {
      elements.phaseLabel.textContent = 'Simulation Phase';
      elements.phaseLabel.style.color = '#ffd700';
    } else {
      elements.phaseLabel.textContent = '';
    }
  }

  function updateBuildMenu(state) {
    const visible = state.phase === 'build';
    elements.buildMenu.style.display = visible ? 'flex' : 'none';

    if (!visible) return;

    const playerMoney = state.players[state.currentPlayer].money;
    const buildBtns = document.querySelectorAll('.build-btn');
    buildBtns.forEach(btn => {
      const type = btn.dataset.building;
      const cost = Game.BUILDINGS[type].cost;
      btn.classList.toggle('disabled', playerMoney < cost);
      btn.classList.toggle('selected', state.selectedBuilding === type);
    });

    elements.demolishBtn.classList.toggle('selected', state.demolishMode);
  }

  function showOverlay(name) {
    elements.titleScreen.classList.add('hidden');
    elements.turnSummary.classList.add('hidden');
    elements.gameOver.classList.add('hidden');

    if (name === 'title') elements.titleScreen.classList.remove('hidden');
    if (name === 'summary') elements.turnSummary.classList.remove('hidden');
    if (name === 'gameover') elements.gameOver.classList.remove('hidden');
  }

  function hideAllOverlays() {
    elements.titleScreen.classList.add('hidden');
    elements.turnSummary.classList.add('hidden');
    elements.gameOver.classList.add('hidden');
  }

  function showTurnSummary(state) {
    const p0 = state.players[0];
    const p1 = state.players[1];

    elements.summaryTitle.textContent = `Turn ${state.turn} Complete`;
    elements.sum1Revenue.textContent = `$${p0.turnRevenue}`;
    elements.sum1Visitors.textContent = p0.turnVisitors;
    elements.sum1Satisfaction.textContent = `${p0.satisfaction}%`;
    elements.sum1Money.textContent = `$${p0.money}`;

    elements.sum2Revenue.textContent = `$${p1.turnRevenue}`;
    elements.sum2Visitors.textContent = p1.turnVisitors;
    elements.sum2Satisfaction.textContent = `${p1.satisfaction}%`;
    elements.sum2Money.textContent = `$${p1.money}`;

    showOverlay('summary');
  }

  function showGameOver(state) {
    const p0 = state.players[0];
    const p1 = state.players[1];
    const winner = Game.getWinner(state);

    if (winner === -1) {
      elements.winnerText.textContent = "It's a tie!";
      elements.winnerText.style.color = '#ffd700';
    } else {
      elements.winnerText.textContent = `${state.players[winner].name} Wins!`;
      elements.winnerText.style.color = state.players[winner].color;
    }

    elements.final1Revenue.textContent = `$${p0.totalRevenue}`;
    elements.final1Visitors.textContent = p0.totalVisitors;
    const avgSat0 = p0.satisfactionCount > 0 ? Math.round(p0.satisfactionSum / p0.satisfactionCount) : 0;
    elements.final1Satisfaction.textContent = `${avgSat0}%`;

    elements.final2Revenue.textContent = `$${p1.totalRevenue}`;
    elements.final2Visitors.textContent = p1.totalVisitors;
    const avgSat1 = p1.satisfactionCount > 0 ? Math.round(p1.satisfactionSum / p1.satisfactionCount) : 0;
    elements.final2Satisfaction.textContent = `${avgSat1}%`;

    showOverlay('gameover');
  }

  return {
    init, updatePanels, updateBuildMenu,
    showOverlay, hideAllOverlays, showTurnSummary, showGameOver
  };
})();
