(() => {
  const boardEl = document.getElementById("board");
  const movesEl = document.getElementById("movesVal");
  const pairsEl = document.getElementById("pairsVal");
  const bestEl = document.getElementById("bestVal");
  const statusEl = document.getElementById("statusText");
  const restartBtn = document.getElementById("restartBtn");
  const sizeGroup = document.getElementById("sizeGroup");

  const SYMBOLS = [
    { id: "diamond", color: "#60a5fa", path: '<polygon points="12,2 22,12 12,22 2,12"/>' },
    { id: "ring", color: "#34d399", path: '<circle cx="12" cy="12" r="8"/>' },
    { id: "triangle", color: "#f59e0b", path: '<polygon points="12,3 22,20 2,20"/>' },
    { id: "hex", color: "#a78bfa", path: '<polygon points="12,2 20,7 20,17 12,22 4,17 4,7"/>' },
    { id: "cross", color: "#f87171", path: '<path d="M12 3v18M3 12h18"/>' },
    { id: "wave", color: "#2dd4bf", path: '<path d="M2 12c3-6 7-6 10 0s7 6 10 0"/>' },
    { id: "square", color: "#fb923c", path: '<rect x="4" y="4" width="16" height="16" rx="2"/>' },
    { id: "star", color: "#facc15", path: '<polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9"/>' },
    { id: "orbit", color: "#38bdf8", path: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4"/>' },
    { id: "chevron", color: "#e879f9", path: '<polyline points="4 16 12 7 20 16"/>' },
    { id: "hourglass", color: "#fb7185", path: '<polygon points="4,3 20,3 12,12 20,21 4,21 12,12"/>' },
    { id: "prism", color: "#4ade80", path: '<polygon points="12,2 21,19 3,19"/><line x1="12" y1="2" x2="12" y2="19"/>' },
  ];

  let pairCount = 8;
  let moves = 0;
  let matchedPairs = 0;
  let openCards = [];
  let locked = false;

  function bestKey() {
    return `arcadedeck_tilematch_best_${pairCount}`;
  }

  function updateBestDisplay() {
    const b = localStorage.getItem(bestKey());
    bestEl.textContent = b ? `${b}m` : "--";
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function init() {
    moves = 0;
    matchedPairs = 0;
    openCards = [];
    locked = false;
    movesEl.textContent = "0";
    pairsEl.textContent = `0/${pairCount}`;
    statusEl.className = "status-text";
    statusEl.textContent = "Match all geometric symbol pairs.";
    updateBestDisplay();

    boardEl.className = `board ${pairCount === 12 ? "cols-6" : "cols-4"}`;
    boardEl.innerHTML = "";

    const deck = shuffle([...SYMBOLS.slice(0, pairCount), ...SYMBOLS.slice(0, pairCount)]);
    deck.forEach((sym) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile";
      btn.dataset.id = sym.id;
      btn.innerHTML = `
        <div class="tile-inner">
          <div class="tile-face tile-back">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          </div>
          <div class="tile-face tile-front">
            <svg viewBox="0 0 24 24" fill="none" stroke="${sym.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              ${sym.path}
            </svg>
          </div>
        </div>
      `;
      btn.addEventListener("click", () => flipCard(btn));
      boardEl.appendChild(btn);
    });
  }

  function flipCard(card) {
    if (locked || card.classList.contains("flipped") || card.classList.contains("matched")) return;
    card.classList.add("flipped");
    openCards.push(card);

    if (openCards.length === 2) {
      moves += 1;
      movesEl.textContent = String(moves);
      const [a, b] = openCards;
      if (a.dataset.id === b.dataset.id) {
        a.classList.add("matched");
        b.classList.add("matched");
        openCards = [];
        matchedPairs += 1;
        pairsEl.textContent = `${matchedPairs}/${pairCount}`;
        if (matchedPairs === pairCount) {
          statusEl.className = "status-text win";
          statusEl.textContent = `Completed in ${moves} moves!`;
          const prev = Number(localStorage.getItem(bestKey()) || Infinity);
          if (moves < prev) {
            localStorage.setItem(bestKey(), String(moves));
            updateBestDisplay();
          }
        }
      } else {
        locked = true;
        setTimeout(() => {
          a.classList.remove("flipped");
          b.classList.remove("flipped");
          openCards = [];
          locked = false;
        }, 620);
      }
    }
  }

  restartBtn.addEventListener("click", init);
  sizeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pairCount = Number(btn.dataset.pairs);
      init();
    });
  });

  init();
})();
