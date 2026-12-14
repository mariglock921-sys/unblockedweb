(() => {
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("scoreVal");
  const livesEl = document.getElementById("livesVal");
  const bestEl = document.getElementById("bestVal");
  const pauseBtn = document.getElementById("pauseBtn");
  const muteBtn = document.getElementById("muteBtn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const modeGroup = document.getElementById("modeGroup");
  const startBtn = document.getElementById("startBtn");

  const BEST_KEY = "arcadedeck_brick_best";
  const ROWS = 5;
  const COLS = 9;
  const ROW_COLORS = ["#f97316", "#f59e0b", "#10b981", "#3b82f6", "#6366f1"];

  let state = "TITLE_MENU";
  let baseSpeed = 4.2;
  let score = 0;
  let lives = 3;
  let best = Number(localStorage.getItem(BEST_KEY) || 0);
  let muted = false;
  let audioCtx = null;
  let rafId = null;
  let keys = { left: false, right: false };

  bestEl.textContent = String(best);

  const paddle = { w: 96, h: 12, x: (canvas.width - 96) / 2, y: canvas.height - 28 };
  const ball = { x: canvas.width / 2, y: canvas.height - 46, r: 7, vx: 3.2, vy: -3.2 };
  let bricks = [];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function beep(freq, dur, type = "sine") {
    if (muted) return;
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.07, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function buildBricks() {
    bricks = [];
    const padX = 24;
    const gap = 7;
    const w = (canvas.width - padX * 2 - gap * (COLS - 1)) / COLS;
    const h = 20;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: padX + c * (w + gap),
          y: 44 + r * (h + gap),
          w,
          h,
          color: ROW_COLORS[r],
          alive: true,
        });
      }
    }
  }

  function resetBall() {
    paddle.x = (canvas.width - paddle.w) / 2;
    ball.x = canvas.width / 2;
    ball.y = paddle.y - ball.r - 2;
    const angle = (Math.random() * 0.5 - 0.25) * Math.PI;
    ball.vx = Math.sin(angle) * baseSpeed;
    ball.vy = -Math.cos(angle) * baseSpeed;
  }

  function startGame() {
    score = 0;
    lives = 3;
    scoreEl.textContent = "0";
    livesEl.textContent = "3";
    buildBricks();
    resetBall();
    state = "PLAYING";
    overlay.classList.add("hidden");
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    beep(440, 0.08, "triangle");
    if (rafId) cancelAnimationFrame(rafId);
    loop();
  }

  function finish(won) {
    state = "GAME_OVER";
    if (rafId) cancelAnimationFrame(rafId);
    pauseBtn.disabled = true;
    if (score > best) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
      bestEl.textContent = String(best);
    }
    overlayTitle.textContent = won ? "Board Cleared!" : "Game Over";
    overlayDesc.textContent = `Score: ${score} · Best: ${best}`;
    modeGroup.style.display = "flex";
    startBtn.textContent = "Play Again";
    overlay.classList.remove("hidden");
    beep(won ? 660 : 180, 0.22, won ? "triangle" : "sawtooth");
  }

  function togglePause() {
    if (state === "PLAYING") {
      state = "PAUSED";
      if (rafId) cancelAnimationFrame(rafId);
      pauseBtn.textContent = "Resume";
      overlayTitle.textContent = "Paused";
      overlayDesc.textContent = "Game paused.";
      modeGroup.style.display = "none";
      startBtn.textContent = "Resume Game";
      overlay.classList.remove("hidden");
    } else if (state === "PAUSED") {
      state = "PLAYING";
      pauseBtn.textContent = "Pause";
      overlay.classList.add("hidden");
      loop();
    }
  }

  function update() {
    if (keys.left) paddle.x -= 6.5;
    if (keys.right) paddle.x += 6.5;
    paddle.x = Math.max(8, Math.min(canvas.width - paddle.w - 8, paddle.x));

    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.x - ball.r <= 0) {
      ball.x = ball.r;
      ball.vx = Math.abs(ball.vx);
      beep(320, 0.04);
    } else if (ball.x + ball.r >= canvas.width) {
      ball.x = canvas.width - ball.r;
      ball.vx = -Math.abs(ball.vx);
      beep(320, 0.04);
    }
    if (ball.y - ball.r <= 0) {
      ball.y = ball.r;
      ball.vy = Math.abs(ball.vy);
      beep(320, 0.04);
    }

    // Paddle bounce
    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x >= paddle.x - 4 &&
      ball.x <= paddle.x + paddle.w + 4
    ) {
      const hitPos = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const speed = Math.hypot(ball.vx, ball.vy);
      const angle = hitPos * (Math.PI / 3);
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      ball.y = paddle.y - ball.r;
      beep(460, 0.05, "triangle");
    }

    // Bricks
    for (const b of bricks) {
      if (!b.alive) continue;
      if (
        ball.x + ball.r > b.x &&
        ball.x - ball.r < b.x + b.w &&
        ball.y + ball.r > b.y &&
        ball.y - ball.r < b.y + b.h
      ) {
        b.alive = false;
        const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
        const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
        if (overlapX < overlapY) ball.vx = -ball.vx;
        else ball.vy = -ball.vy;
        score += 25;
        scoreEl.textContent = String(score);
        beep(580 + (score % 200), 0.06, "sine");
        break;
      }
    }

    if (bricks.every((b) => !b.alive)) {
      finish(true);
      return;
    }

    if (ball.y - ball.r > canvas.height) {
      lives -= 1;
      livesEl.textContent = String(lives);
      beep(190, 0.16, "sawtooth");
      if (lives <= 0) {
        finish(false);
        return;
      }
      resetBall();
    }
  }

  function draw() {
    ctx.fillStyle = "#11161d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 6);
    ctx.fill();

    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (state !== "PLAYING") return;
    update();
    draw();
    if (state === "PLAYING") {
      rafId = requestAnimationFrame(loop);
    }
  }

  function movePaddleClient(clientX) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const target = (clientX - rect.left) * scaleX - paddle.w / 2;
    paddle.x = Math.max(8, Math.min(canvas.width - paddle.w - 8, target));
  }

  canvas.addEventListener("mousemove", (e) => movePaddleClient(e.clientX));
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches[0]) movePaddleClient(e.touches[0].clientX);
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
    if (e.key === " " && (state === "PLAYING" || state === "PAUSED")) {
      e.preventDefault();
      togglePause();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
  });

  modeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      modeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      baseSpeed = Number(btn.dataset.speed);
    });
  });

  startBtn.addEventListener("click", () => {
    if (state === "PAUSED") togglePause();
    else startGame();
  });
  pauseBtn.addEventListener("click", togglePause);
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
  });

  buildBricks();
  draw();
})();
