(() => {
  const SERVERS = [
    {
      id: "arcade",
      short: "AC",
      name: "Arcade Commons",
      channels: [
        { id: "general", name: "general", topic: "Main hangout for games, music, and video links." },
        { id: "high-scores", name: "high-scores", topic: "Share your Snake, Brick Breaker, and Minesweeper bests." },
        { id: "co-op-lounge", name: "co-op-lounge", topic: "Casual match discussion and strategy tips." },
      ],
      members: [
        { name: "Mira Vance", initials: "MV", role: "Moderator · Online" },
        { name: "Kaito Beats", initials: "KB", role: "Listening to PulseFM" },
        { name: "Devon Lee", initials: "DL", role: "Playing Grid Snake" },
        { name: "Nora Lin", initials: "NL", role: "Online" },
      ],
    },
    {
      id: "music-club",
      short: "PF",
      name: "Synth & Lo-Fi",
      channels: [
        { id: "now-playing", name: "now-playing", topic: "Drop what track you are spinning in PulseFM." },
        { id: "synth-patches", name: "synth-patches", topic: "Web Audio oscillators, chords, and BPM ideas." },
      ],
      members: [
        { name: "Maren Sol", initials: "MS", role: "Host · Online" },
        { name: "Kaito Beats", initials: "KB", role: "Online" },
        { name: "Stillwater", initials: "SW", role: "Idle" },
      ],
    },
    {
      id: "video-den",
      short: "SB",
      name: "StreamBox Den",
      channels: [
        { id: "watch-party", name: "watch-party", topic: "Queue up StreamBox visual loops and YouTube links." },
        { id: "feedback", name: "feedback", topic: "Suggest new channels and playlists." },
      ],
      members: [
        { name: "StreetLens", initials: "SL", role: "Creator · Online" },
        { name: "AudioLab", initials: "AL", role: "Online" },
      ],
    },
  ];

  const DEFAULT_MESSAGES = {
    "arcade:general": [
      { id: "m1", author: "Mira Vance", initials: "MV", time: "12:14", text: "Welcome to GuildHall! Everything here is stored locally in your browser.", likes: 3, replyTo: null },
      { id: "m2", author: "Devon Lee", initials: "DL", time: "12:18", text: "Just hit 240 points in Grid Snake on Turbo mode.", likes: 2, replyTo: null },
    ],
    "arcade:high-scores": [
      { id: "m3", author: "Nora Lin", initials: "NL", time: "11:42", text: "Cleared 9x9 Minesweeper in 31 seconds!", likes: 4, replyTo: null },
    ],
    "music-club:now-playing": [
      { id: "m4", author: "Maren Sol", initials: "MS", time: "10:05", text: "Looping Late Night Lo-Fi while working on puzzle levels.", likes: 2, replyTo: null },
    ],
    "video-den:watch-party": [
      { id: "m5", author: "StreetLens", initials: "SL", time: "13:02", text: "Midnight Tokyo Rain Walk is up on StreamBox.", likes: 5, replyTo: null },
    ],
  };

  const STORAGE_KEY = "arcadedeck_guildhall_msgs";
  let messagesByRoom = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || structuredClone(DEFAULT_MESSAGES);

  let serverIdx = 0;
  let channelId = SERVERS[0].channels[0].id;
  let replyTarget = null;
  let userLiked = new Set();

  const serverRail = document.getElementById("serverRail");
  const serverNameEl = document.getElementById("serverName");
  const channelListEl = document.getElementById("channelList");
  const channelTitleEl = document.getElementById("channelTitle");
  const channelTopicEl = document.getElementById("channelTopic");
  const messageFeedEl = document.getElementById("messageFeed");
  const membersListEl = document.getElementById("membersList");
  const messageInput = document.getElementById("messageInput");
  const composerForm = document.getElementById("composerForm");
  const usernameInput = document.getElementById("usernameInput");
  const replyBar = document.getElementById("replyBar");
  const replyText = document.getElementById("replyText");
  const cancelReplyBtn = document.getElementById("cancelReplyBtn");
  const clearChannelBtn = document.getElementById("clearChannelBtn");

  function roomKey() {
    return `${SERVERS[serverIdx].id}:${channelId}`;
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messagesByRoom));
  }

  function renderServers() {
    serverRail.innerHTML = "";
    SERVERS.forEach((srv, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `server-btn ${idx === serverIdx ? "active" : ""}`;
      btn.title = srv.name;
      btn.textContent = srv.short;
      btn.addEventListener("click", () => {
        serverIdx = idx;
        channelId = srv.channels[0].id;
        replyTarget = null;
        renderAll();
      });
      serverRail.appendChild(btn);
    });
  }

  function renderChannels() {
    const srv = SERVERS[serverIdx];
    serverNameEl.textContent = srv.name;
    channelListEl.innerHTML = "";
    srv.channels.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `channel-btn ${ch.id === channelId ? "active" : ""}`;
      btn.textContent = `# ${ch.name}`;
      btn.addEventListener("click", () => {
        channelId = ch.id;
        replyTarget = null;
        renderAll();
      });
      channelListEl.appendChild(btn);
    });

    const activeChannel = srv.channels.find((c) => c.id === channelId) || srv.channels[0];
    channelTitleEl.textContent = `# ${activeChannel.name}`;
    channelTopicEl.textContent = activeChannel.topic;
    messageInput.placeholder = `Message #${activeChannel.name}`;
  }

  function renderMembers() {
    const srv = SERVERS[serverIdx];
    membersListEl.innerHTML = "";
    srv.members.forEach((m) => {
      const row = document.createElement("div");
      row.className = "member-row";
      row.innerHTML = `
        <div class="msg-avatar">${m.initials}</div>
        <div class="member-meta">
          <div class="member-name">${m.name}</div>
          <div class="member-role">${m.role}</div>
        </div>
      `;
      membersListEl.appendChild(row);
    });
  }

  function renderMessages() {
    const key = roomKey();
    const list = messagesByRoom[key] || [];
    messageFeedEl.innerHTML = "";

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "channel-topic";
      empty.textContent = "No messages in this channel yet. Start the conversation below.";
      messageFeedEl.appendChild(empty);
    }

    list.forEach((msg) => {
      const card = document.createElement("div");
      card.className = "msg-card";

      const replyHtml = msg.replyTo ? `<div class="msg-reply-ref">Replying to ${msg.replyTo}</div>` : "";
      const isLiked = userLiked.has(msg.id);

      card.innerHTML = `
        <div class="msg-avatar">${msg.initials}</div>
        <div class="msg-body">
          ${replyHtml}
          <div class="msg-head">
            <span class="msg-author"></span>
            <span class="msg-time">${msg.time}</span>
          </div>
          <div class="msg-text"></div>
          <div class="msg-actions">
            <button type="button" class="react-btn ${isLiked ? "active" : ""}">+1 (${msg.likes || 0})</button>
            <button type="button" class="react-btn reply-trigger">Reply</button>
          </div>
        </div>
      `;
      card.querySelector(".msg-author").textContent = msg.author;
      card.querySelector(".msg-text").textContent = msg.text;

      card.querySelector(".react-btn").addEventListener("click", () => {
        if (userLiked.has(msg.id)) {
          userLiked.delete(msg.id);
          msg.likes = Math.max(0, (msg.likes || 1) - 1);
        } else {
          userLiked.add(msg.id);
          msg.likes = (msg.likes || 0) + 1;
        }
        save();
        renderMessages();
      });

      card.querySelector(".reply-trigger").addEventListener("click", () => {
        replyTarget = `${msg.author}: ${msg.text.slice(0, 40)}`;
        replyText.textContent = `Replying to ${replyTarget}`;
        replyBar.classList.remove("hidden");
        messageInput.focus();
      });

      messageFeedEl.appendChild(card);
    });

    messageFeedEl.scrollTop = messageFeedEl.scrollHeight;
  }

  function renderAll() {
    renderServers();
    renderChannels();
    renderMembers();
    renderMessages();
    replyBar.classList.toggle("hidden", !replyTarget);
  }

  composerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;
    const author = usernameInput.value.trim() || "PlayerOne";
    const initials = author.slice(0, 2).toUpperCase();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const key = roomKey();
    if (!messagesByRoom[key]) messagesByRoom[key] = [];
    messagesByRoom[key].push({
      id: `m_${Date.now()}`,
      author,
      initials,
      time,
      text,
      likes: 0,
      replyTo: replyTarget,
    });
    replyTarget = null;
    replyBar.classList.add("hidden");
    messageInput.value = "";
    save();
    renderMessages();
  });

  cancelReplyBtn.addEventListener("click", () => {
    replyTarget = null;
    replyBar.classList.add("hidden");
  });

  clearChannelBtn.addEventListener("click", () => {
    const key = roomKey();
    messagesByRoom[key] = DEFAULT_MESSAGES[key] ? structuredClone(DEFAULT_MESSAGES[key]) : [];
    save();
    renderMessages();
  });

  renderAll();
})();
