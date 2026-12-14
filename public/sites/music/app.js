(() => {
  const TRACKS = [
    {
      id: "lofi-rain",
      title: "Late Night Lo-Fi",
      artist: "Kaito Beats",
      desc: "Warm Rhodes & Soft Vinyl Beat",
      genre: "Focus",
      bpm: 84,
      duration: 144,
      palette: ["#1e3a8a", "#2563eb"],
      chords: [[261.63, 329.63, 392.0, 493.88], [220.0, 261.63, 329.63, 392.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]],
      wave: "triangle",
    },
    {
      id: "analog-drift",
      title: "Analog Drift",
      artist: "Maren Sol",
      desc: "Warm Sawtooth Arpeggios",
      genre: "Electronic",
      bpm: 108,
      duration: 168,
      palette: ["#064e3b", "#10b981"],
      chords: [[293.66, 349.23, 440.0, 523.25], [261.63, 329.63, 392.0, 493.88], [220.0, 261.63, 329.63, 440.0], [246.94, 293.66, 392.0, 493.88]],
      wave: "sawtooth",
    },
    {
      id: "coffeehouse-rhodes",
      title: "Coffeehouse Rhodes",
      artist: "Nora Lin",
      desc: "Mellow Electric Piano Loop",
      genre: "Focus",
      bpm: 76,
      duration: 152,
      palette: ["#7c2d12", "#f97316"],
      chords: [[246.94, 293.66, 369.99, 440.0], [220.0, 261.63, 329.63, 392.0], [196.0, 246.94, 293.66, 369.99], [164.81, 246.94, 293.66, 392.0]],
      wave: "sine",
    },
    {
      id: "horizon-synth",
      title: "Horizon Synth",
      artist: "Vektor Radio",
      desc: "Night Drive Bass & Pad",
      genre: "Electronic",
      bpm: 118,
      duration: 185,
      palette: ["#312e81", "#6366f1"],
      chords: [[220.0, 277.18, 329.63, 440.0], [196.0, 246.94, 293.66, 392.0], [174.61, 220.0, 261.63, 349.23], [164.81, 207.65, 246.94, 329.63]],
      wave: "sawtooth",
    },
    {
      id: "arcade-groove",
      title: "Arcade Chip Groove",
      artist: "Pixel Ensemble",
      desc: "8-Bit Pulse Wave Melody",
      genre: "Retro",
      bpm: 128,
      duration: 130,
      palette: ["#881337", "#e11d48"],
      chords: [[329.63, 392.0, 493.88, 659.25], [293.66, 369.99, 440.0, 587.33], [261.63, 329.63, 392.0, 523.25], [246.94, 293.66, 392.0, 493.88]],
      wave: "square",
    },
    {
      id: "deep-focus",
      title: "Deep Focus Pad",
      artist: "Stillwater",
      desc: "Slow Harmonic Ambient Drone",
      genre: "Focus",
      bpm: 64,
      duration: 210,
      palette: ["#0f172a", "#0284c7"],
      chords: [[196.0, 293.66, 392.0, 493.88], [174.61, 261.63, 349.23, 440.0], [220.0, 329.63, 440.0, 523.25], [196.0, 293.66, 392.0, 440.0]],
      wave: "sine",
    },
  ];

  const FAV_KEY = "arcadedeck_pulsefm_favs";
  let favorites = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
  let currentFilter = "all";
  let searchTerm = "";
  let currentTrackIndex = 0;
  let isPlaying = false;
  let isShuffle = false;
  let isLoop = false;
  let elapsed = 0;
  let volume = 0.7;

  let audioCtx = null;
  let masterGain = null;
  let analyser = null;
  let stepTimer = null;
  let clockTimer = null;
  let stepCount = 0;

  const trackTableBody = document.getElementById("trackTableBody");
  const searchInput = document.getElementById("searchInput");
  const libraryCount = document.getElementById("libraryCount");
  const coverArt = document.getElementById("coverArt");
  const miniArt = document.getElementById("miniArt");
  const nowGenre = document.getElementById("nowGenre");
  const nowTitle = document.getElementById("nowTitle");
  const nowArtist = document.getElementById("nowArtist");
  const barTitle = document.getElementById("barTitle");
  const barArtist = document.getElementById("barArtist");
  const heroPlayBtn = document.getElementById("heroPlayBtn");
  const heroFavBtn = document.getElementById("heroFavBtn");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const loopBtn = document.getElementById("loopBtn");
  const progressSlider = document.getElementById("progressSlider");
  const volumeSlider = document.getElementById("volumeSlider");
  const timeCurrent = document.getElementById("timeCurrent");
  const timeTotal = document.getElementById("timeTotal");
  const visCanvas = document.getElementById("visCanvas");
  const visCtx = visCanvas.getContext("2d");

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volume * 0.25;
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function triggerSynthStep() {
    if (!isPlaying || !audioCtx) return;
    const track = TRACKS[currentTrackIndex];
    const now = audioCtx.currentTime;
    const beatSec = 60 / track.bpm / 2;
    const chord = track.chords[Math.floor(stepCount / 4) % track.chords.length];
    const arpNote = chord[stepCount % chord.length];

    // Pad chord on beat 0
    if (stepCount % 4 === 0) {
      chord.slice(0, 3).forEach((freq) => {
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = track.wave;
        osc.frequency.setValueAtTime(freq * 0.5, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(950, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + beatSec * 3.8);
        osc.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + beatSec * 3.9);
      });
    }

    // Melody arpeggio note
    const mOsc = audioCtx.createOscillator();
    const mGain = audioCtx.createGain();
    mOsc.type = track.wave === "sawtooth" ? "triangle" : track.wave;
    mOsc.frequency.setValueAtTime(arpNote, now);
    mGain.gain.setValueAtTime(0.001, now);
    mGain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + beatSec * 0.9);
    mOsc.connect(mGain);
    mGain.connect(masterGain);
    mOsc.start(now);
    mOsc.stop(now + beatSec * 0.95);

    // Soft kick/hihat pulse
    if (stepCount % 2 === 0) {
      const kOsc = audioCtx.createOscillator();
      const kGain = audioCtx.createGain();
      kOsc.type = "sine";
      kOsc.frequency.setValueAtTime(110, now);
      kOsc.frequency.exponentialRampToValueAtTime(42, now + 0.1);
      kGain.gain.setValueAtTime(0.18, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      kOsc.connect(kGain);
      kGain.connect(masterGain);
      kOsc.start(now);
      kOsc.stop(now + 0.13);
    }

    stepCount += 1;
  }

  function startAudioLoop() {
    stopAudioLoop();
    ensureAudio();
    const track = TRACKS[currentTrackIndex];
    const intervalMs = (60 / track.bpm / 2) * 1000;
    triggerSynthStep();
    stepTimer = setInterval(triggerSynthStep, intervalMs);
    clockTimer = setInterval(() => {
      elapsed += 1;
      if (elapsed >= track.duration) {
        if (isLoop) {
          elapsed = 0;
        } else {
          playNext();
          return;
        }
      }
      updateProgressUI();
    }, 1000);
  }

  function stopAudioLoop() {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  function updateProgressUI() {
    const track = TRACKS[currentTrackIndex];
    timeCurrent.textContent = fmtTime(elapsed);
    timeTotal.textContent = fmtTime(track.duration);
    progressSlider.value = String(Math.min(100, (elapsed / track.duration) * 100));
  }

  function updateTrackDisplay() {
    const track = TRACKS[currentTrackIndex];
    const grad = `linear-gradient(135deg, ${track.palette[0]}, ${track.palette[1]})`;
    coverArt.style.background = grad;
    miniArt.style.background = grad;
    nowGenre.textContent = `${track.genre} · ${track.bpm} BPM`;
    nowTitle.textContent = track.title;
    nowArtist.textContent = `${track.artist} · ${track.desc}`;
    barTitle.textContent = track.title;
    barArtist.textContent = track.artist;
    heroFavBtn.textContent = favorites.has(track.id) ? "Saved in Favorites" : "Save Favorite";
    heroPlayBtn.textContent = isPlaying ? "Pause Track" : "Play Track";
    playPauseBtn.textContent = isPlaying ? "Pause" : "Play";
    updateProgressUI();
    renderTrackTable();
  }

  function togglePlay() {
    isPlaying = !isPlaying;
    if (isPlaying) startAudioLoop();
    else stopAudioLoop();
    updateTrackDisplay();
  }

  function selectTrack(idx, autoPlay = true) {
    currentTrackIndex = idx;
    elapsed = 0;
    stepCount = 0;
    isPlaying = autoPlay;
    if (isPlaying) startAudioLoop();
    else stopAudioLoop();
    updateTrackDisplay();
  }

  function playNext() {
    if (isShuffle) {
      const next = Math.floor(Math.random() * TRACKS.length);
      selectTrack(next, true);
    } else {
      selectTrack((currentTrackIndex + 1) % TRACKS.length, true);
    }
  }

  function playPrev() {
    if (elapsed > 4) {
      elapsed = 0;
      updateProgressUI();
      return;
    }
    selectTrack((currentTrackIndex - 1 + TRACKS.length) % TRACKS.length, true);
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
    updateTrackDisplay();
  }

  function getFilteredTracks() {
    return TRACKS.map((t, idx) => ({ ...t, idx })).filter((t) => {
      if (currentFilter === "favorites" && !favorites.has(t.id)) return false;
      if (currentFilter !== "all" && currentFilter !== "favorites" && t.genre !== currentFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.genre.toLowerCase().includes(q);
      }
      return true;
    });
  }

  function renderTrackTable() {
    const items = getFilteredTracks();
    libraryCount.textContent = `${items.length} track${items.length === 1 ? "" : "s"}`;
    trackTableBody.innerHTML = "";
    items.forEach((t, i) => {
      const tr = document.createElement("tr");
      tr.className = `track-row ${t.idx === currentTrackIndex ? "active" : ""}`;
      const isFav = favorites.has(t.id);
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>
          <div class="track-name">${t.title}</div>
          <div class="track-sub">${t.artist}</div>
        </td>
        <td>${t.genre}</td>
        <td>${t.bpm}</td>
        <td>${fmtTime(t.duration)}</td>
        <td><button type="button" class="fav-toggle ${isFav ? "saved" : ""}">${isFav ? "Saved" : "Save"}</button></td>
      `;
      tr.querySelector(".fav-toggle").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(t.id);
      });
      tr.addEventListener("click", () => selectTrack(t.idx, true));
      trackTableBody.appendChild(tr);
    });
  }

  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    visCtx.fillStyle = "#0e1116";
    visCtx.fillRect(0, 0, visCanvas.width, visCanvas.height);

    const bars = 24;
    const barW = visCanvas.width / bars - 2;
    let data = null;
    if (analyser && isPlaying) {
      data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
    }
    for (let i = 0; i < bars; i++) {
      const raw = data ? data[i % data.length] / 255 : 0.08;
      const h = Math.max(4, raw * (visCanvas.height - 8));
      visCtx.fillStyle = isPlaying ? "#3b82f6" : "#27303f";
      visCtx.fillRect(i * (barW + 2), visCanvas.height - h, barW, h);
    }
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTrackTable();
    });
  });

  searchInput.addEventListener("input", (e) => {
    searchTerm = e.target.value;
    renderTrackTable();
  });

  heroPlayBtn.addEventListener("click", togglePlay);
  playPauseBtn.addEventListener("click", togglePlay);
  heroFavBtn.addEventListener("click", () => toggleFavorite(TRACKS[currentTrackIndex].id));
  nextBtn.addEventListener("click", playNext);
  prevBtn.addEventListener("click", playPrev);
  shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
  });
  loopBtn.addEventListener("click", () => {
    isLoop = !isLoop;
    loopBtn.classList.toggle("active", isLoop);
  });
  progressSlider.addEventListener("input", (e) => {
    const track = TRACKS[currentTrackIndex];
    elapsed = Math.floor((Number(e.target.value) / 100) * track.duration);
    timeCurrent.textContent = fmtTime(elapsed);
  });
  volumeSlider.addEventListener("input", (e) => {
    volume = Number(e.target.value) / 100;
    if (masterGain) masterGain.gain.value = volume * 0.25;
  });

  updateTrackDisplay();
  drawVisualizer();
})();
