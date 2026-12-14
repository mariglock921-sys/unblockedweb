(() => {
  const gridEl = document.getElementById("grid");
  const minesLeftEl = document.getElementById("minesLeft");
  const timerEl = document.getElementById("timerVal");
  const statusEl = document.getElementById("statusText");
  const flagModeBtn = document.getElementById("flagModeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const sizeGroup = document.getElementById("sizeGroup");

  let size = 9;
  let totalMines = 10;
  let board = [];
  let firstClick = true;
  let gameOver = false;
  let flagMode = false;
  let flagsCount = 0;
  let elapsed = 0;
  let timerId = null;

  function startTimer() {
    if (timerId) return;
    timerId = setInterval(() => {
      elapsed += 1;
      timerEl.textContent = `${elapsed}s`;
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function initBoard() {
    stopTimer();
    elapsed = 0;
    timerEl.textContent = "0s";
    firstClick = true;
    gameOver = false;
    flagsCount = 0;
    minesLeftEl.textContent = String(totalMines);
    statusEl.className = "status-text";
    statusEl.textContent = "Left-click to reveal · Right-click to flag";

    board = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => ({
        r,
        c,
        mine: false,
        revealed: false,
        flagged: false,
        adj: 0,
      }))
    );
    render();
  }

  function placeMines(safeR, safeC) {
    let placed = 0;
    while (placed < totalMines) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      if (board[r][c].mine) continue;
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      board[r][c].mine = true;
      placed++;
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (board[r][c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr][nc].mine) {
              count++;
            }
          }
        }
        board[r][c].adj = count;
      }
    }
  }

  function reveal(r, c) {
    const cell = board[r][c];
    if (gameOver || cell.revealed || cell.flagged) return;
    if (firstClick) {
      firstClick = false;
      placeMines(r, c);
      startTimer();
    }
    cell.revealed = true;
    if (cell.mine) {
      gameOver = true;
      stopTimer();
      board.flat().forEach((x) => {
        if (x.mine) x.revealed = true;
      });
      statusEl.className = "status-text lose";
      statusEl.textContent = "Mine triggered! Click New Board to retry.";
      render();
      return;
    }

    if (cell.adj === 0) {
      const stack = [[r, c]];
      while (stack.length > 0) {
        const [cr, cc] = stack.pop();
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
              const neighbor = board[nr][nc];
              if (!neighbor.revealed && !neighbor.flagged && !neighbor.mine) {
                neighbor.revealed = true;
                if (neighbor.adj === 0) stack.push([nr, nc]);
              }
            }
          }
        }
      }
    }

    checkWin();
    render();
  }

  function toggleFlag(r, c) {
    const cell = board[r][c];
    if (gameOver || cell.revealed) return;
    cell.flagged = !cell.flagged;
    flagsCount += cell.flagged ? 1 : -1;
    minesLeftEl.textContent = String(totalMines - flagsCount);
    render();
  }

  function checkWin() {
    const safeCells = board.flat().filter((x) => !x.mine);
    if (safeCells.every((x) => x.revealed)) {
      gameOver = true;
      stopTimer();
      statusEl.className = "status-text win";
      statusEl.textContent = `Board cleared in ${elapsed}s!`;
    }
  }

  function render() {
    gridEl.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
    gridEl.innerHTML = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cell";
        if (cell.revealed) {
          btn.classList.add("revealed");
          if (cell.mine) {
            btn.classList.add("mine");
            btn.textContent = "×";
          } else if (cell.adj > 0) {
            btn.classList.add(`n${cell.adj}`);
            btn.textContent = String(cell.adj);
          }
        } else if (cell.flagged) {
          btn.classList.add("flagged");
          btn.textContent = "⚑";
        }
        btn.addEventListener("click", () => {
          if (flagMode) toggleFlag(r, c);
          else reveal(r, c);
        });
        btn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          toggleFlag(r, c);
        });
        gridEl.appendChild(btn);
      }
    }
  }

  flagModeBtn.addEventListener("click", () => {
    flagMode = !flagMode;
    flagModeBtn.textContent = flagMode ? "Flag Mode: On" : "Flag Mode: Off";
    flagModeBtn.classList.toggle("active", flagMode);
  });

  restartBtn.addEventListener("click", initBoard);

  sizeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      size = Number(btn.dataset.size);
      totalMines = Number(btn.dataset.mines);
      initBoard();
    });
  });

  initBoard();
})();
