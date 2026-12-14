(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("scoreVal");
  const bestEl = document.getElementById("bestVal");
  const pauseBtn = document.getElementById("pauseBtn");
  const muteBtn = document.getElementById("muteBtn");
  const overlayMenu = document.getElementById("overlayMenu");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const speedSelector = document.getElementById("speedSelector");
  const startBtn = document.getElementById("startBtn");

  const GRID_SIZE = 20;
  const CELL = canvas.width / GRID_SIZE;
  const BEST_KEY = "arcadedeck_snake_best";

  let state = "TITLE_MENU"; // TITLE_MENU | PLAYING | PAUSED | GAME_OVER
  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = { x: 14, y: 10 };
  let score = 0;
  let best = Number(localStorage.getItem(BEST_KEY) || 0);
  let tickMs = 105;
  let timerId = null;
  let muted = false;
  let audioCtx = null;

  bestEl.textContent = String(best);

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08) {
    if (muted) return;
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function spawnFood() {
    const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
    const open = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (!occupied.has(`${x},${y}`)) open.push({ x, y });
      }
    }
    if (open.length === 0) return;
    food = open[Math.floor(Math.random() * open.length)];
  }

  function resetGame() {
    snake = [
      { x: 7, y: 10 },
      { x: 6, y: 10 },
      { x: 5, y: 10 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    scoreEl.textContent = "0";
    spawnFood();
  }

  function startGame() {
    if (timerId) clearInterval(timerId);
    resetGame();
    state = "PLAYING";
    overlayMenu.classList.add("hidden");
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    playTone(520, 0.09, "triangle", 0.08);
    draw();
    timerId = setInterval(step, tickMs);
  }

  function togglePause() {
    if (state === "PLAYING") {
      state = "PAUSED";
      clearInterval(timerId);
      timerId = null;
      pauseBtn.textContent = "Resume";
      overlayTitle.textContent = "Paused";
      overlayDesc.textContent = "Take a breather. Resume whenever you are ready.";
      speedSelector.style.display = "none";
      startBtn.textContent = "Resume Game";
      overlayMenu.classList.remove("hidden");
    } else if (state === "PAUSED") {
      state = "PLAYING";
      pauseBtn.textContent = "Pause";
      overlayMenu.classList.add("hidden");
      timerId = setInterval(step, tickMs);
    }
  }

  function endGame() {
    state = "GAME_OVER";
    clearInterval(timerId);
    timerId = null;
    pauseBtn.disabled = true;
    playTone(170, 0.25, "sawtooth", 0.09);
    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
      bestEl.textContent = String(best);
    }
    overlayTitle.textContent = "Game Over";
    overlayDesc.textContent = `Final Score: ${score}. Best Score: ${best}.`;
    speedSelector.style.display = "flex";
    startBtn.textContent = "Play Again";
    overlayMenu.classList.remove("hidden");
  }

  function step() {
    if (state !== "PLAYING") return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      endGame();
      return;
    }

    const willEat = head.x === food.x && head.y === food.y;
    const bodyToCheck = willEat ? snake : snake.slice(0, -1);
    if (bodyToCheck.some((seg) => seg.x === head.x && seg.y === head.y)) {
      endGame();
      return;
    }

    snake.unshift(head);
    if (willEat) {
      score += 10;
      scoreEl.textContent = String(score);
      playTone(660, 0.08, "sine", 0.09);
      spawnFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function draw() {
    ctx.fillStyle = "#11161d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines
    ctx.strokeStyle = "#1b222d";
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID_SIZE; i++) {
      const p = i * CELL;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(canvas.width, p);
      ctx.stroke();
    }

    // Apple
    const fx = food.x * CELL + CELL / 2;
    const fy = food.y * CELL + CELL / 2;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(fx, fy, CELL * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(fx - 1, fy - CELL * 0.44, 3, 4);

    // Snake
    snake.forEach((seg, idx) => {
      const pad = idx === 0 ? 1.5 : 2.5;
      const x = seg.x * CELL + pad;
      const y = seg.y * CELL + pad;
      const size = CELL - pad * 2;
      ctx.fillStyle = idx === 0 ? "#22c55e" : "#16a34a";
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, 5);
      ctx.fill();

      if (idx === 0) {
        ctx.fillStyle = "#0e1116";
        const eyeOffsetX = dir.x === 0 ? 5 : dir.x > 0 ? 12 : 4;
        const eyeOffsetY = dir.y === 0 ? 5 : dir.y > 0 ? 12 : 4;
        if (dir.x !== 0) {
          ctx.beginPath();
          ctx.arc(x + eyeOffsetX, y + 5, 2, 0, Math.PI * 2);
          ctx.arc(x + eyeOffsetX, y + size - 5, 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x + 5, y + eyeOffsetY, 2, 0, Math.PI * 2);
          ctx.arc(x + size - 5, y + eyeOffsetY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  function setDirection(name) {
    if (state !== "PLAYING") return;
    if (name === "UP" && dir.y !== 1) nextDir = { x: 0, y: -1 };
    if (name === "DOWN" && dir.y !== -1) nextDir = { x: 0, y: 1 };
    if (name === "LEFT" && dir.x !== 1) nextDir = { x: -1, y: 0 };
    if (name === "RIGHT" && dir.x !== -1) nextDir = { x: 1, y: 0 };
  }

  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }
    if (k === "arrowup" || k === "w") setDirection("UP");
    if (k === "arrowdown" || k === "s") setDirection("DOWN");
    if (k === "arrowleft" || k === "a") setDirection("LEFT");
    if (k === "arrowright" || k === "d") setDirection("RIGHT");
    if (k === " " && (state === "PLAYING" || state === "PAUSED")) togglePause();
  });

  document.querySelectorAll(".dpad-btn").forEach((btn) => {
    btn.addEventListener("click", () => setDirection(btn.dataset.dir));
  });

  speedSelector.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      speedSelector.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      tickMs = Number(btn.dataset.speed);
    });
  });

  startBtn.addEventListener("click", () => {
    if (state === "PAUSED") {
      togglePause();
    } else {
      startGame();
    }
  });

  pauseBtn.addEventListener("click", togglePause);
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  });

  resetGame();
  draw();
})();
