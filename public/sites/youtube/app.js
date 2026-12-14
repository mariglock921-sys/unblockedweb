(() => {
  const VIDEOS = [
    {
      id: "tokyo-rain",
      title: "Midnight Tokyo Rain Walk · Ambient Loop",
      channel: "StreetLens",
      initials: "SL",
      cat: "Visuals",
      views: "142K views",
      age: "3 days ago",
      duration: 90,
      theme: "rain",
      colors: ["#0f172a", "#38bdf8"],
      desc: "Procedural animated rainfall reflection scene with synthesized water acoustics.",
      freq: 220,
    },
    {
      id: "shader-waves",
      title: "Harmonic Sine Waves · Visual Synthesizer",
      channel: "AudioLab",
      initials: "AL",
      cat: "Music",
      views: "88K views",
      age: "1 week ago",
      duration: 120,
      theme: "waves",
      colors: ["#1e1b4b", "#6366f1"],
      desc: "Real-time multi-layer oscilloscope waves paired with warm harmonic drone tones.",
      freq: 261.63,
    },
    {
      id: "arcade-speedrun",
      title: "Retro Vector Tunnel · 60 FPS Visual Run",
      channel: "PixelSpeed",
      initials: "PS",
      cat: "Gaming",
      views: "310K views",
      age: "2 weeks ago",
      duration: 75,
      theme: "tunnel",
      colors: ["#450a0a", "#f97316"],
      desc: "Classic wireframe horizon flyover inspired by 1980s vector arcade cabinets.",
      freq: 196.0,
    },
    {
      id: "orbital-drift",
      title: "Low Earth Orbit · Starfield Telemetry",
      channel: "OrbitalFeed",
      initials: "OF",
      cat: "Visuals",
      views: "64K views",
      age: "5 days ago",
      duration: 110,
      theme: "stars",
      colors: ["#064e3b", "#10b981"],
      desc: "Deep space parallax starfield rendered live at 60 frames per second.",
      freq: 174.61,
    },
    {
      id: "chiptune-live",
      title: "8-Bit Beat Session · Live Pulse Matrix",
      channel: "ChipFactory",
      initials: "CF",
      cat: "Music",
      views: "205K views",
      age: "1 month ago",
      duration: 95,
      theme: "matrix",
      colors: ["#3b0764", "#ec4899"],
      desc: "Animated rhythmic beat matrix synchronized to browser square-wave synthesis.",
      freq: 293.66,
    },
  ];

  const COMMENTS_KEY = "arcadedeck_streambox_comments";
  const SUBS_KEY = "arcadedeck_streambox_subs";
  const savedComments = JSON.parse(localStorage.getItem(COMMENTS_KEY) || "{}");
  const subs = new Set(JSON.parse(localStorage.getItem(SUBS_KEY) || "[]"));

  let currentCat = "All";
  let searchQuery = "";
  let currentIdx = 0;
  let playing = false;
  let muted = false;
  let speed = 1;
  let currentTime = 0;
  let tick = 0;
  let isExternalMode = false;
  let likesMap = new Map(VIDEOS.map((v, i) => [v.id, 1200 + i * 340]));
  let likedSet = new Set();

  let audioCtx = null;
  let oscNode = null;
  let gainNode = null;

  const canvas = document.getElementById("videoCanvas");
  const ctx = canvas.getContext("2d");
  const ytEmbed = document.getElementById("ytEmbed");
  const returnBuiltInBtn = document.getElementById("returnBuiltInBtn");
  const timeline = document.getElementById("timeline");
  const playBtn = document.getElementById("playBtn");
  const muteBtn = document.getElementById("muteBtn");
  const speedBtn = document.getElementById("speedBtn");
  const timeLabel = document.getElementById("timeLabel");
  const vidTitle = document.getElementById("vidTitle");
  const channelAvatar = document.getElementById("channelAvatar");
  const channelName = document.getElementById("channelName");
  const vidStats = document.getElementById("vidStats");
  const vidDesc = document.getElementById("vidDesc");
  const subBtn = document.getElementById("subBtn");
  const likeBtn = document.getElementById("likeBtn");
  const saveBtn = document.getElementById("saveBtn");
  const queueList = document.getElementById("queueList");
  const commentList = document.getElementById("commentList");
  const commentForm = document.getElementById("commentForm");
  const commentInput = document.getElementById("commentInput");
  const searchInput = document.getElementById("searchInput");
  const loadUrlBtn = document.getElementById("loadUrlBtn");

  function fmt(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function startAudio() {
    if (muted || isExternalMode) return;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    stopAudio();
    const v = VIDEOS[currentIdx];
    oscNode = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();
    oscNode.type = "sine";
    oscNode.frequency.value = v.freq;
    gainNode.gain.value = 0.03;
    oscNode.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscNode.start();
  }

  function stopAudio() {
    if (oscNode) {
      try { oscNode.stop(); } catch {}
      oscNode.disconnect();
      oscNode = null;
    }
  }

  function parseYouTubeEmbed(raw) {
    const val = raw.trim();
    const match = val.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
    if (/^[A-Za-z0-9_-]{11}$/.test(val)) return `https://www.youtube.com/embed/${val}`;
    return null;
  }

  function switchToBuiltIn() {
    isExternalMode = false;
    ytEmbed.src = "";
    ytEmbed.classList.add("hidden");
    canvas.classList.remove("hidden");
    returnBuiltInBtn.classList.add("hidden");
    timeline.disabled = false;
    playBtn.disabled = false;
  }

  function loadVideo(idx, autoPlay = true) {
    switchToBuiltIn();
    currentIdx = idx;
    currentTime = 0;
    playing = autoPlay;
    if (playing) startAudio();
    else stopAudio();
    updateUI();
  }

  function updateUI() {
    const v = VIDEOS[currentIdx];
    vidTitle.textContent = v.title;
    channelAvatar.textContent = v.initials;
    channelName.textContent = v.channel;
    vidStats.textContent = `${v.views} · ${v.age}`;
    vidDesc.textContent = v.desc;
    playBtn.textContent = playing ? "Pause" : "Play";
    timeLabel.textContent = `${fmt(currentTime)} / ${fmt(v.duration)}`;
    timeline.value = String((currentTime / v.duration) * 100);

    const isSub = subs.has(v.channel);
    subBtn.textContent = isSub ? "Subscribed" : "Subscribe";
    subBtn.classList.toggle("subscribed", isSub);

    const likes = likesMap.get(v.id) || 0;
    likeBtn.textContent = `${likedSet.has(v.id) ? "Liked" : "Like"} (${likes})`;

    renderComments();
    renderQueue();
  }

  function renderComments() {
    const v = VIDEOS[currentIdx];
    const list = savedComments[v.id] || [
      { author: "Alex Mercer", text: "Super clean visual loop, great background stream." },
      { author: "Samira K.", text: "Audio synthesis works smoothly right inside the browser." },
    ];
    commentList.innerHTML = "";
    list.forEach((c) => {
      const div = document.createElement("div");
      div.className = "comment-item";
      div.innerHTML = `<div class="comment-author">${c.author}</div><div class="comment-body"></div>`;
      div.querySelector(".comment-body").textContent = c.text;
      commentList.appendChild(div);
    });
  }

  function renderQueue() {
    const items = VIDEOS.map((v, idx) => ({ ...v, idx })).filter((v) => {
      if (currentCat !== "All" && v.cat !== currentCat) return false;
      if (searchQuery && !parseYouTubeEmbed(searchQuery)) {
        const q = searchQuery.toLowerCase();
        return v.title.toLowerCase().includes(q) || v.channel.toLowerCase().includes(q);
      }
      return true;
    });
    queueList.innerHTML = "";
    items.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `queue-card ${v.idx === currentIdx ? "active" : ""}`;
      btn.innerHTML = `
        <div class="q-thumb" style="background: linear-gradient(135deg, ${v.colors[0]}, ${v.colors[1]})">${fmt(v.duration)}</div>
        <div>
          <div class="q-title">${v.title}</div>
          <div class="q-meta">${v.channel} · ${v.views}</div>
        </div>
      `;
      btn.addEventListener("click", () => loadVideo(v.idx, true));
      queueList.appendChild(btn);
    });
  }

  function drawFrame() {
    requestAnimationFrame(drawFrame);
    if (isExternalMode) return;
    const v = VIDEOS[currentIdx];
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#090c12");
    grad.addColorStop(1, v.colors[0]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const t = tick * 0.025 * (playing ? speed : 0.15);

    if (v.theme === "waves") {
      for (let layer = 0; layer < 4; layer++) {
        ctx.beginPath();
        ctx.strokeStyle = layer % 2 === 0 ? v.colors[1] : "#93c5fd";
        ctx.lineWidth = 2.5;
        for (let x = 0; x <= w; x += 8) {
          const y = h / 2 + Math.sin(x * 0.012 + t + layer * 0.8) * (40 + layer * 16);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (v.theme === "rain") {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 70; i++) {
        const x = ((i * 73 + t * 22) % w);
        const y = ((i * 47 + t * 180) % h);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 18);
        ctx.stroke();
      }
    } else if (v.theme === "tunnel") {
      ctx.strokeStyle = v.colors[1];
      ctx.lineWidth = 2;
      for (let i = 1; i <= 10; i++) {
        const scale = ((i + t * 2) % 10) / 10;
        const rw = w * scale;
        const rh = h * scale;
        ctx.strokeRect((w - rw) / 2, (h - rh) / 2, rw, rh);
      }
    } else if (v.theme === "stars") {
      ctx.fillStyle = "#e2e8f0";
      for (let i = 0; i < 90; i++) {
        const x = ((i * 97 + t * (10 + (i % 4) * 8)) % w);
        const y = (i * 53) % h;
        const r = (i % 3) + 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const cols = 16;
      const rows = 9;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pulse = Math.sin(t * 2 + r * 0.5 + c * 0.4) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(236, 72, 153, ${0.12 + pulse * 0.45})`;
          ctx.fillRect(c * cw + 6, r * ch + 6, cw - 12, ch - 12);
        }
      }
    }

    if (playing) {
      tick += 1;
    }
  }

  setInterval(() => {
    if (!playing || isExternalMode) return;
    const v = VIDEOS[currentIdx];
    currentTime = Math.min(v.duration, currentTime + speed);
    if (currentTime >= v.duration) {
      loadVideo((currentIdx + 1) % VIDEOS.length, true);
      return;
    }
    timeLabel.textContent = `${fmt(currentTime)} / ${fmt(v.duration)}`;
    timeline.value = String((currentTime / v.duration) * 100);
  }, 1000);

  playBtn.addEventListener("click", () => {
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Play";
    if (playing) startAudio();
    else stopAudio();
  });

  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "Audio: Off" : "Audio: On";
    if (muted) stopAudio();
    else if (playing) startAudio();
  });

  speedBtn.addEventListener("click", () => {
    const speeds = [1, 1.5, 2, 0.5];
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    speedBtn.textContent = `${speed}x`;
  });

  timeline.addEventListener("input", (e) => {
    const v = VIDEOS[currentIdx];
    currentTime = Math.floor((Number(e.target.value) / 100) * v.duration);
    timeLabel.textContent = `${fmt(currentTime)} / ${fmt(v.duration)}`;
  });

  subBtn.addEventListener("click", () => {
    const ch = VIDEOS[currentIdx].channel;
    if (subs.has(ch)) subs.delete(ch);
    else subs.add(ch);
    localStorage.setItem(SUBS_KEY, JSON.stringify([...subs]));
    updateUI();
  });

  likeBtn.addEventListener("click", () => {
    const id = VIDEOS[currentIdx].id;
    const cur = likesMap.get(id) || 0;
    if (likedSet.has(id)) {
      likedSet.delete(id);
      likesMap.set(id, cur - 1);
    } else {
      likedSet.add(id);
      likesMap.set(id, cur + 1);
    }
    updateUI();
  });

  saveBtn.addEventListener("click", () => {
    saveBtn.textContent = saveBtn.textContent === "Save" ? "Saved" : "Save";
  });

  commentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = commentInput.value.trim();
    if (!txt) return;
    const id = VIDEOS[currentIdx].id;
    const existing = savedComments[id] || [
      { author: "Alex Mercer", text: "Super clean visual loop, great background stream." },
    ];
    existing.unshift({ author: "You", text: txt });
    savedComments[id] = existing;
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(savedComments));
    commentInput.value = "";
    renderComments();
  });

  loadUrlBtn.addEventListener("click", () => {
    const embedUrl = parseYouTubeEmbed(searchInput.value);
    if (!embedUrl) {
      searchQuery = searchInput.value;
      renderQueue();
      return;
    }
    isExternalMode = true;
    playing = false;
    stopAudio();
    canvas.classList.add("hidden");
    ytEmbed.src = embedUrl;
    ytEmbed.classList.remove("hidden");
    returnBuiltInBtn.classList.remove("hidden");
    vidTitle.textContent = "Embedded YouTube Stream";
    vidDesc.textContent = `Loaded external embed: ${embedUrl}`;
  });

  returnBuiltInBtn.addEventListener("click", () => loadVideo(currentIdx, true));

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderQueue();
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentCat = btn.dataset.cat;
      renderQueue();
    });
  });

  updateUI();
  drawFrame();
})();
