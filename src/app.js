const storageKey = "musicplayer-state-v3";
const previousStorageKey = "yoru-player-state-v2";
const legacyStorageKey = "mocha-arch-player-state-v1";
const barsTotal = 32;
const spectrumBars = 48;

const defaultState = {
  tracks: [],
  playlists: [],
  selectedTrackId: null,
  activePlaylistId: "library",
  openPlaylistId: null,
  queueTab: "queue",
  isShuffle: false,
  repeatMode: "off",
  volume: 0.82
};

let state = loadState();
let queue = [];
let sleepTimer = {
  timeoutId: null,
  intervalId: null,
  endsAt: null,
  mode: "off"
};
let selectedSleepMinutes = 30;

const elements = {
  audio: document.querySelector("#audioPlayer"),
  closeWindowButton: document.querySelector("#closeWindowButton"),
  minimizeWindowButton: document.querySelector("#minimizeWindowButton"),
  maximizeWindowButton: document.querySelector("#maximizeWindowButton"),
  clock: document.querySelector("#clock"),
  titleTrackCount: document.querySelector("#titleTrackCount"),
  titleMode: document.querySelector("#titleMode"),
  libraryCount: document.querySelector("#libraryCount"),
  addMusicButton: document.querySelector("#addMusicButton"),
  createPlaylistButton: document.querySelector("#createPlaylistButton"),
  newPlaylistForm: document.querySelector("#newPlaylistForm"),
  playlistNameInput: document.querySelector("#playlistNameInput"),
  savePlaylistButton: document.querySelector("#savePlaylistButton"),
  searchInput: document.querySelector("#searchInput"),
  playlistList: document.querySelector("#playlistList"),
  trackList: document.querySelector("#trackList"),
  formatLabel: document.querySelector("#formatLabel"),
  vinylWrap: document.querySelector("#vinylWrap"),
  artBox: document.querySelector("#artBox"),
  coverImage: document.querySelector("#coverImage"),
  vinylLabel: document.querySelector("#vinylLabel"),
  statusBadge: document.querySelector("#statusBadge"),
  trackIndex: document.querySelector("#trackIndex"),
  trackFormat: document.querySelector("#trackFormat"),
  trackTitle: document.querySelector("#trackTitle"),
  trackArtist: document.querySelector("#trackArtist"),
  trackAlbum: document.querySelector("#trackAlbum"),
  spectrum: document.querySelector("#spectrum"),
  currentTime: document.querySelector("#currentTime"),
  duration: document.querySelector("#duration"),
  progressTrack: document.querySelector("#progressTrack"),
  progressFill: document.querySelector("#progressFill"),
  blockBar: document.querySelector("#blockBar"),
  assignCoverButton: document.querySelector("#assignCoverButton"),
  removeCoverButton: document.querySelector("#removeCoverButton"),
  addToPlaylistButton: document.querySelector("#addToPlaylistButton"),
  showAllButton: document.querySelector("#showAllButton"),
  infoButton: document.querySelector("#infoButton"),
  queueTabButton: document.querySelector("#queueTabButton"),
  playlistsTabButton: document.querySelector("#playlistsTabButton"),
  queueBody: document.querySelector("#queueBody"),
  shuffleButton: document.querySelector("#shuffleButton"),
  shuffleLabel: document.querySelector("#shuffleLabel"),
  previousButton: document.querySelector("#previousButton"),
  playButton: document.querySelector("#playButton"),
  playIcon: document.querySelector("#playIcon"),
  playLabel: document.querySelector("#playLabel"),
  nextButton: document.querySelector("#nextButton"),
  repeatButton: document.querySelector("#repeatButton"),
  repeatLabel: document.querySelector("#repeatLabel"),
  barCurrentTime: document.querySelector("#barCurrentTime"),
  barDuration: document.querySelector("#barDuration"),
  barProgressTrack: document.querySelector("#barProgressTrack"),
  barProgressFill: document.querySelector("#barProgressFill"),
  queueLabel: document.querySelector("#queueLabel"),
  volumeSlider: document.querySelector("#volumeSlider"),
  volumePercent: document.querySelector("#volumePercent"),
  sleepButton: document.querySelector("#sleepButton"),
  playlistDialog: document.querySelector("#playlistDialog"),
  playlistChoices: document.querySelector("#playlistChoices"),
  sleepDialog: document.querySelector("#sleepDialog"),
  confirmSleepButton: document.querySelector("#confirmSleepButton")
};

hydrate();
bindEvents();
renderSpectrum();
render();
updateClock();
window.setInterval(updateClock, 1000);
window.setInterval(animateSpectrum, 180);

function loadState() {
  try {
    const savedRaw = localStorage.getItem(storageKey) ?? localStorage.getItem(previousStorageKey) ?? localStorage.getItem(legacyStorageKey);
    const saved = JSON.parse(savedRaw);
    return {
      ...defaultState,
      ...saved,
      tracks: Array.isArray(saved?.tracks) ? saved.tracks : [],
      playlists: Array.isArray(saved?.playlists) ? saved.playlists : []
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function hydrate() {
  elements.audio.volume = state.volume;
  elements.volumeSlider.value = Math.round(state.volume * 100);
  updateVolumeVisual();

  if (!state.activePlaylistId) {
    state.activePlaylistId = "library";
  }

  if (!state.queueTab) {
    state.queueTab = "queue";
  }

  if (state.openPlaylistId && !state.playlists.some((playlist) => playlist.id === state.openPlaylistId)) {
    state.openPlaylistId = null;
  }

  if (!state.selectedTrackId && state.tracks.length > 0) {
    state.selectedTrackId = state.tracks[0].id;
  }

  buildQueue();
  const selected = getSelectedTrack();
  if (selected) {
    loadTrack(selected, false);
  }
}

function bindEvents() {
  elements.closeWindowButton.addEventListener("click", () => window.mochaArch.closeWindow());
  elements.minimizeWindowButton.addEventListener("click", () => window.mochaArch.minimizeWindow());
  elements.maximizeWindowButton.addEventListener("click", () => window.mochaArch.maximizeWindow());

  elements.addMusicButton.addEventListener("click", addMusic);
  elements.createPlaylistButton.addEventListener("click", togglePlaylistForm);
  elements.savePlaylistButton.addEventListener("click", createPlaylist);
  elements.playlistNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      createPlaylist();
    }
  });

  elements.searchInput.addEventListener("input", () => {
    buildQueue();
    renderLibrary();
    renderQueuePane();
    renderHeader();
  });

  elements.artBox.addEventListener("click", assignCoverToSelected);
  elements.assignCoverButton.addEventListener("click", assignCoverToSelected);
  elements.removeCoverButton.addEventListener("click", removeCoverFromSelected);
  elements.addToPlaylistButton.addEventListener("click", openPlaylistDialog);
  elements.showAllButton.addEventListener("click", () => {
    state.activePlaylistId = "library";
    elements.searchInput.value = "";
    buildQueue();
    saveAndRender();
  });
  elements.infoButton.addEventListener("click", showTrackInfo);

  elements.artBox.addEventListener("dragover", (event) => event.preventDefault());
  elements.artBox.addEventListener("drop", handleCoverDrop);

  elements.queueTabButton.addEventListener("click", () => switchTab("queue"));
  elements.playlistsTabButton.addEventListener("click", () => switchTab("playlists"));

  elements.shuffleButton.addEventListener("click", () => {
    state.isShuffle = !state.isShuffle;
    buildQueue();
    saveAndRender();
  });

  elements.repeatButton.addEventListener("click", () => {
    state.repeatMode = state.repeatMode === "off" ? "one" : state.repeatMode === "one" ? "all" : "off";
    saveAndRender();
  });

  elements.previousButton.addEventListener("click", playPrevious);
  elements.nextButton.addEventListener("click", () => playNext(false));
  elements.playButton.addEventListener("click", togglePlay);

  elements.progressTrack.addEventListener("click", seekFromClick);
  elements.barProgressTrack.addEventListener("click", seekFromClick);

  elements.volumeSlider.addEventListener("input", () => {
    state.volume = Number(elements.volumeSlider.value) / 100;
    elements.audio.volume = state.volume;
    updateVolumeVisual();
    saveState();
  });

  elements.sleepButton.addEventListener("click", openSleepDialog);
  document.querySelectorAll(".t-opt").forEach((button) => {
    button.addEventListener("click", () => selectSleepOption(button));
  });
  elements.sleepDialog.addEventListener("close", () => {
    if (elements.sleepDialog.returnValue === "default") {
      confirmSleepTimer();
    }
    elements.sleepDialog.returnValue = "";
  });

  elements.audio.addEventListener("loadedmetadata", () => {
    persistSelectedDuration();
    updateProgress();
    renderNowPlaying(getSelectedTrack());
    renderQueuePane();
  });
  elements.audio.addEventListener("timeupdate", updateProgress);
  elements.audio.addEventListener("play", renderPlaybackState);
  elements.audio.addEventListener("pause", renderPlaybackState);
  elements.audio.addEventListener("ended", () => {
    if (state.repeatMode === "one") {
      elements.audio.currentTime = 0;
      elements.audio.play();
      return;
    }
    playNext(true);
  });
  elements.audio.addEventListener("error", () => {
    elements.trackAlbum.innerHTML = 'file unavailable<span class="cursor"></span>';
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.matches("input, textarea")) {
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      togglePlay();
    } else if (event.code === "ArrowRight") {
      playNext(false);
    } else if (event.code === "ArrowLeft") {
      playPrevious();
    } else if (event.key.toLowerCase() === "s") {
      state.isShuffle = !state.isShuffle;
      buildQueue();
      saveAndRender();
    } else if (event.key.toLowerCase() === "r") {
      state.repeatMode = state.repeatMode === "off" ? "one" : state.repeatMode === "one" ? "all" : "off";
      saveAndRender();
    }
  });
}

async function addMusic() {
  const files = await window.mochaArch.chooseAudioFiles();
  if (!files.length) {
    return;
  }

  const existingPaths = new Set(state.tracks.map((track) => track.path));
  const nextTracks = files
    .filter((file) => !existingPaths.has(file.path))
    .map((file) => ({
      id: crypto.randomUUID(),
      title: cleanTitle(file.name),
      artist: "local file",
      album: getFolderName(file.path),
      path: file.path,
      fileUrl: file.fileUrl,
      coverUrl: "",
      coverPath: "",
      duration: 0,
      addedAt: Date.now()
    }));

  if (!nextTracks.length) {
    return;
  }

  state.tracks = [...state.tracks, ...nextTracks];
  state.selectedTrackId = nextTracks[0].id;
  state.activePlaylistId = "library";
  buildQueue();
  loadTrack(nextTracks[0], false);
  saveAndRender();
}

async function assignCoverToSelected() {
  const selected = getSelectedTrack();
  if (!selected) {
    return;
  }

  const cover = await window.mochaArch.chooseCoverImage();
  if (!cover) {
    return;
  }

  setTrackCover(selected.id, cover.fileUrl, cover.path);
}

function handleCoverDrop(event) {
  event.preventDefault();
  const selected = getSelectedTrack();
  const file = event.dataTransfer.files?.[0];
  if (!selected || !file || !file.type.startsWith("image/")) {
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    setTrackCover(selected.id, String(reader.result), file.name);
  });
  reader.readAsDataURL(file);
}

function setTrackCover(trackId, coverUrl, coverPath) {
  state.tracks = state.tracks.map((track) =>
    track.id === trackId
      ? {
          ...track,
          coverUrl,
          coverPath
        }
      : track
  );
  saveAndRender();
}

function removeCoverFromSelected() {
  const selected = getSelectedTrack();
  if (!selected || !selected.coverUrl) {
    return;
  }

  setTrackCover(selected.id, "", "");
}

function togglePlaylistForm() {
  elements.newPlaylistForm.hidden = !elements.newPlaylistForm.hidden;
  if (!elements.newPlaylistForm.hidden) {
    elements.playlistNameInput.focus();
  }
}

function createPlaylist() {
  const name = elements.playlistNameInput.value.trim();
  if (!name) {
    return;
  }

  state.playlists = [
    ...state.playlists,
    {
      id: crypto.randomUUID(),
      name,
      trackIds: []
    }
  ];
  elements.playlistNameInput.value = "";
  elements.newPlaylistForm.hidden = true;
  state.activePlaylistId = state.playlists.at(-1).id;
  state.queueTab = "playlists";
  state.openPlaylistId = state.playlists.at(-1).id;
  buildQueue();
  saveAndRender();
}

function openPlaylistDialog() {
  const selected = getSelectedTrack();
  if (!selected) {
    return;
  }

  elements.playlistChoices.innerHTML = "";

  if (!state.playlists.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Create a playlist first.";
    elements.playlistChoices.append(empty);
  } else {
    state.playlists.forEach((playlist) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "playlist-choice";
      button.textContent = playlist.trackIds.includes(selected.id)
        ? `Added to ${playlist.name}`
        : `+ ${playlist.name}`;
      button.addEventListener("click", () => {
        addSelectedToPlaylist(playlist.id);
        elements.playlistDialog.close();
      });
      elements.playlistChoices.append(button);
    });
  }

  elements.playlistDialog.showModal();
}

function addSelectedToPlaylist(playlistId) {
  const selected = getSelectedTrack();
  if (!selected) {
    return;
  }

  addTrackToPlaylist(selected.id, playlistId);
}

function addTrackToPlaylist(trackId, playlistId) {
  state.playlists = state.playlists.map((playlist) => {
    if (playlist.id !== playlistId || playlist.trackIds.includes(trackId)) {
      return playlist;
    }

    return {
      ...playlist,
      trackIds: [...playlist.trackIds, trackId]
    };
  });

  saveAndRender();
}

function removeTrackFromPlaylist(trackId, playlistId) {
  state.playlists = state.playlists.map((playlist) => {
    if (playlist.id !== playlistId) {
      return playlist;
    }

    return {
      ...playlist,
      trackIds: playlist.trackIds.filter((id) => id !== trackId)
    };
  });

  buildQueue();
  if (state.activePlaylistId === playlistId && !queue.some((track) => track.id === state.selectedTrackId)) {
    state.selectedTrackId = queue[0]?.id ?? state.tracks[0]?.id ?? null;
    const selected = getSelectedTrack();
    if (selected) {
      loadTrack(selected, false);
    }
  }
  saveAndRender();
}

function selectPlaylist(playlistId, openDetail = true) {
  state.activePlaylistId = playlistId;
  state.openPlaylistId = playlistId === "library" ? null : playlistId;
  state.queueTab = playlistId === "library" || !openDetail ? "queue" : "playlists";
  buildQueue();

  if (!queue.some((track) => track.id === state.selectedTrackId)) {
    state.selectedTrackId = queue[0]?.id ?? state.tracks[0]?.id ?? null;
    const selected = getSelectedTrack();
    if (selected) {
      loadTrack(selected, false);
    }
  }

  saveAndRender();
}

function switchTab(tab) {
  state.queueTab = tab;
  if (tab === "queue") {
    state.openPlaylistId = null;
  }
  saveAndRender();
}

function selectTrack(trackId, shouldPlay = true) {
  const track = state.tracks.find((item) => item.id === trackId);
  if (!track) {
    return;
  }

  state.selectedTrackId = trackId;
  loadTrack(track, shouldPlay);
  saveAndRender();
}

function loadTrack(track, shouldPlay) {
  if (!track) {
    return;
  }

  if (elements.audio.src !== track.fileUrl) {
    elements.audio.src = track.fileUrl;
    elements.audio.load();
  }

  renderNowPlaying(track);

  if (shouldPlay) {
    elements.audio.play().catch(() => {
      elements.trackAlbum.innerHTML = 'playback blocked or file missing<span class="cursor"></span>';
    });
  }
}

function togglePlay() {
  const selected = getSelectedTrack();
  if (!selected) {
    addMusic();
    return;
  }

  if (!elements.audio.src) {
    loadTrack(selected, true);
    return;
  }

  if (elements.audio.paused) {
    elements.audio.play().catch(() => {
      elements.trackAlbum.innerHTML = 'playback blocked or file missing<span class="cursor"></span>';
    });
  } else {
    elements.audio.pause();
  }
}

function playPrevious() {
  if (!queue.length) {
    return;
  }

  if (elements.audio.currentTime > 4) {
    elements.audio.currentTime = 0;
    return;
  }

  const index = getQueueIndex();
  const previous = queue[index - 1] ?? queue[queue.length - 1];
  selectTrack(previous.id, true);
}

function playNext(fromEnded) {
  if (!queue.length) {
    return;
  }

  const index = getQueueIndex();
  const next = queue[index + 1];

  if (!next && state.repeatMode !== "all" && fromEnded) {
    elements.audio.pause();
    elements.audio.currentTime = 0;
    renderPlaybackState();
    return;
  }

  selectTrack((next ?? queue[0]).id, true);
}

function seekFromClick(event) {
  if (!Number.isFinite(elements.audio.duration)) {
    return;
  }

  const rect = event.currentTarget.getBoundingClientRect();
  const percent = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  elements.audio.currentTime = percent * elements.audio.duration;
  updateProgress();
}

function getQueueIndex() {
  const index = queue.findIndex((track) => track.id === state.selectedTrackId);
  return index >= 0 ? index : 0;
}

function buildQueue() {
  const searchTerm = elements.searchInput?.value.trim().toLowerCase() ?? "";
  let nextQueue = [...state.tracks];

  if (state.activePlaylistId !== "library") {
    const playlist = state.playlists.find((item) => item.id === state.activePlaylistId);
    const playlistIds = new Set(playlist?.trackIds ?? []);
    nextQueue = nextQueue.filter((track) => playlistIds.has(track.id));
  }

  if (searchTerm) {
    nextQueue = nextQueue.filter((track) =>
      `${track.title} ${track.artist} ${track.album}`.toLowerCase().includes(searchTerm)
    );
  }

  if (state.isShuffle) {
    nextQueue = shuffleTracks(nextQueue, state.selectedTrackId);
  }

  queue = nextQueue;
}

function shuffleTracks(tracks, selectedTrackId) {
  const selected = tracks.find((track) => track.id === selectedTrackId);
  const rest = tracks.filter((track) => track.id !== selectedTrackId);

  for (let index = rest.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [rest[index], rest[swapIndex]] = [rest[swapIndex], rest[index]];
  }

  return selected ? [selected, ...rest] : rest;
}

function saveAndRender() {
  saveState();
  render();
}

function render() {
  buildQueue();
  renderHeader();
  renderLibrary();
  renderQueuePane();
  renderNowPlaying(getSelectedTrack());
  renderControls();
  updateProgress();
}

function renderHeader() {
  const countLabel = `${state.tracks.length} track${state.tracks.length === 1 ? "" : "s"}`;
  elements.titleTrackCount.textContent = String(state.tracks.length).padStart(2, "0");
  elements.libraryCount.textContent = countLabel;
  elements.titleMode.textContent = state.activePlaylistId === "library" ? "library" : "playlist";
  elements.formatLabel.textContent = "[mp3 - local]";
}

function renderLibrary() {
  elements.playlistList.innerHTML = "";
  elements.playlistList.append(
    createPlaylistNav({
      id: "library",
      name: "All Tracks",
      trackIds: state.tracks.map((track) => track.id),
      icon: "*"
    })
  );

  state.playlists.forEach((playlist) => {
    elements.playlistList.append(createPlaylistNav({ ...playlist, icon: "#" }));
  });

  elements.trackList.innerHTML = "";
  const tracks = getVisibleTracks();

  if (!tracks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = state.tracks.length ? "No matching tracks." : "Add local MP3 files to build your library.";
    elements.trackList.append(empty);
    return;
  }

  const root = document.createElement("div");
  root.className = "tree-item";
  root.innerHTML = `<span class="ti">v</span><span class="tree-name">~/Music</span>`;
  elements.trackList.append(root);

  tracks.forEach((track) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tree-item tree-indent2 track";
    button.classList.toggle("active", track.id === state.selectedTrackId);
    button.addEventListener("click", () => selectTrack(track.id, true));

    const icon = document.createElement("span");
    icon.className = "ti";
    icon.textContent = track.id === state.selectedTrackId && !elements.audio.paused ? ">" : "=";

    const name = document.createElement("span");
    name.className = "tree-name";
    name.textContent = `${slugName(track.title)}.mp3`;

    button.append(icon, name);
    elements.trackList.append(button);
  });
}

function renderQueuePane() {
  elements.queueTabButton.classList.toggle("active", state.queueTab === "queue");
  elements.playlistsTabButton.classList.toggle("active", state.queueTab === "playlists");
  elements.queueBody.innerHTML = "";

  if (state.queueTab === "playlists") {
    renderPlaylistsPane();
    return;
  }

  const section = document.createElement("div");
  section.className = "q-section-label";
  section.textContent = "-- Up Next --------------";
  elements.queueBody.append(section);

  if (!queue.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Queue is empty.";
    elements.queueBody.append(empty);
    return;
  }

  queue.forEach((track, index) => {
    elements.queueBody.append(createQueueItem(track, index));
  });
}

function renderPlaylistsPane() {
  const openPlaylist = state.playlists.find((playlist) => playlist.id === state.openPlaylistId);
  if (openPlaylist) {
    renderPlaylistDetail(openPlaylist);
    return;
  }

  const section = document.createElement("div");
  section.className = "q-section-label";
  section.textContent = "My Playlists";
  elements.queueBody.append(section);

  elements.queueBody.append(
    createPlaylistQueueItem({
      id: "library",
      name: "All Tracks",
      trackIds: state.tracks.map((track) => track.id)
    })
  );

  state.playlists.forEach((playlist) => {
    elements.queueBody.append(createPlaylistQueueItem(playlist));
  });

  const newButton = document.createElement("button");
  newButton.type = "button";
  newButton.className = "new-pl-btn";
  newButton.innerHTML = 'New playlist<span class="cursor"></span>';
  newButton.addEventListener("click", togglePlaylistForm);
  elements.queueBody.append(newButton);
}

function renderPlaylistDetail(playlist) {
  const section = document.createElement("div");
  section.className = "q-section-label";
  section.textContent = playlist.name;
  elements.queueBody.append(section);

  const toolbar = document.createElement("div");
  toolbar.className = "playlist-toolbar";

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "mini-action";
  backButton.textContent = "Back";
  backButton.addEventListener("click", () => {
    state.openPlaylistId = null;
    saveAndRender();
  });

  const addSelectedButton = document.createElement("button");
  addSelectedButton.type = "button";
  addSelectedButton.className = "mini-action";
  addSelectedButton.textContent = "Add Selected";
  addSelectedButton.disabled = !getSelectedTrack();
  addSelectedButton.addEventListener("click", () => {
    const selected = getSelectedTrack();
    if (selected) {
      addTrackToPlaylist(selected.id, playlist.id);
    }
  });

  toolbar.append(backButton, addSelectedButton);
  elements.queueBody.append(toolbar);

  if (!state.tracks.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Add MP3 files before editing this playlist.";
    elements.queueBody.append(empty);
    return;
  }

  state.tracks.forEach((track) => {
    elements.queueBody.append(createPlaylistTrackRow(track, playlist));
  });
}

function renderNowPlaying(track) {
  if (!track) {
    elements.statusBadge.textContent = "IDLE";
    elements.statusBadge.className = "td-playing-badge idle";
    elements.trackIndex.textContent = "00 / 00";
    elements.trackFormat.textContent = "mp3 - offline";
    elements.trackTitle.textContent = "Add local MP3s";
    elements.trackArtist.textContent = "~/Music";
    elements.trackAlbum.innerHTML = 'Ready for local music<span class="cursor"></span>';
    elements.vinylLabel.textContent = "MUSIC";
    elements.coverImage.hidden = true;
    elements.artBox.classList.remove("has-art");
    return;
  }

  const index = getQueueIndex() + 1;
  elements.trackIndex.textContent = `${String(index).padStart(2, "0")} / ${String(queue.length || 1).padStart(2, "0")}`;
  elements.trackFormat.textContent = "mp3 - local";
  elements.trackTitle.textContent = track.title;
  elements.trackArtist.textContent = track.artist || "local file";
  elements.trackAlbum.innerHTML = `${track.album || getFolderName(track.path)}<span class="cursor"></span>`;
  elements.vinylLabel.textContent = track.title.slice(0, 8).toUpperCase();

  if (track.coverUrl) {
    elements.coverImage.src = track.coverUrl;
    elements.coverImage.hidden = false;
    elements.artBox.classList.add("has-art");
  } else {
    elements.coverImage.hidden = true;
    elements.artBox.classList.remove("has-art");
  }

  const duration = Number.isFinite(elements.audio.duration) ? elements.audio.duration : track.duration;
  if (duration) {
    elements.duration.textContent = formatTime(duration);
    elements.barDuration.textContent = formatTime(duration);
  }
}

function renderControls() {
  elements.shuffleButton.classList.toggle("active", state.isShuffle);
  elements.shuffleLabel.textContent = state.isShuffle ? "on" : "off";
  elements.repeatButton.classList.toggle("active", state.repeatMode !== "off");
  elements.repeatLabel.textContent = state.repeatMode;
  elements.assignCoverButton.disabled = !getSelectedTrack();
  elements.removeCoverButton.disabled = !getSelectedTrack()?.coverUrl;
  elements.addToPlaylistButton.disabled = !getSelectedTrack();
  elements.showAllButton.disabled = state.activePlaylistId === "library" && !elements.searchInput.value;
  elements.queueLabel.textContent = getQueueLabel();
  renderPlaybackState();
}

function renderPlaybackState() {
  const selected = getSelectedTrack();
  const isPlaying = selected && !elements.audio.paused;
  elements.vinylWrap.classList.toggle("paused", !isPlaying);
  elements.playButton.classList.toggle("playing", Boolean(isPlaying));
  elements.playIcon.textContent = isPlaying ? "||" : ">";
  elements.playLabel.textContent = isPlaying ? "PAUSE" : "PLAY";

  if (!selected) {
    elements.statusBadge.textContent = "IDLE";
    elements.statusBadge.className = "td-playing-badge idle";
  } else {
    elements.statusBadge.textContent = isPlaying ? "> PLAYING" : "|| PAUSED";
    elements.statusBadge.className = `td-playing-badge${isPlaying ? "" : " paused"}`;
  }

  renderLibrary();
  renderQueuePane();
}

function updateProgress() {
  const duration = Number.isFinite(elements.audio.duration) ? elements.audio.duration : 0;
  const current = Number.isFinite(elements.audio.currentTime) ? elements.audio.currentTime : 0;
  const percent = duration ? (current / duration) * 100 : 0;

  elements.currentTime.textContent = formatTime(current);
  elements.barCurrentTime.textContent = formatTime(current);
  elements.duration.textContent = formatTime(duration);
  elements.barDuration.textContent = formatTime(duration);
  elements.progressFill.style.width = `${percent}%`;
  elements.barProgressFill.style.width = `${percent}%`;
  renderBlockBar(percent);
}

function persistSelectedDuration() {
  const selected = getSelectedTrack();
  if (!selected || !Number.isFinite(elements.audio.duration)) {
    return;
  }

  const duration = Math.round(elements.audio.duration);
  if (Math.abs((selected.duration || 0) - duration) < 1) {
    return;
  }

  state.tracks = state.tracks.map((track) =>
    track.id === selected.id
      ? {
          ...track,
          duration
        }
      : track
  );
  buildQueue();
  saveState();
}

function renderBlockBar(percent) {
  const filled = Math.round((percent / 100) * barsTotal);
  let html = "";

  for (let index = 0; index < barsTotal; index += 1) {
    if (index < filled - 1) {
      html += '<span class="filled">#</span>';
    } else if (index === filled - 1) {
      html += '<span class="tip">=</span>';
    } else {
      html += "<span>-</span>";
    }
  }

  elements.blockBar.innerHTML = html;
}

function renderSpectrum() {
  elements.spectrum.innerHTML = "";
  for (let index = 0; index < spectrumBars; index += 1) {
    const bar = document.createElement("div");
    bar.className = "s-bar";
    bar.style.height = `${2 + Math.random() * 16}px`;
    elements.spectrum.append(bar);
  }
}

function animateSpectrum() {
  const selected = getSelectedTrack();
  const isPlaying = selected && !elements.audio.paused;
  const duration = Number.isFinite(elements.audio.duration) ? elements.audio.duration : 0;
  const progress = duration ? elements.audio.currentTime / duration : 0;
  const bars = [...elements.spectrum.querySelectorAll(".s-bar")];

  bars.forEach((bar, index) => {
    const threshold = index / bars.length;
    const height = isPlaying ? 2 + Math.random() * 22 : 2 + (index % 5);
    bar.style.height = `${height}px`;
    bar.classList.toggle("lit", threshold < progress);
    bar.classList.toggle("peak", isPlaying && threshold < progress && Math.random() > 0.82);
  });
}

function openSleepDialog() {
  document.querySelectorAll(".t-opt").forEach((button) => {
    button.classList.toggle("sel", Number(button.dataset.minutes) === selectedSleepMinutes);
  });
  elements.sleepDialog.showModal();
}

function selectSleepOption(button) {
  selectedSleepMinutes = Number(button.dataset.minutes);
  document.querySelectorAll(".t-opt").forEach((option) => option.classList.remove("sel"));
  button.classList.add("sel");
}

function confirmSleepTimer() {
  if (selectedSleepMinutes === -1) {
    clearSleepTimer();
    return;
  }

  const selected = getSelectedTrack();
  const duration = Number.isFinite(elements.audio.duration) ? elements.audio.duration : 0;
  const seconds = selectedSleepMinutes === 0
    ? Math.max(1, Math.ceil(duration - elements.audio.currentTime))
    : selectedSleepMinutes * 60;

  if (!selected && selectedSleepMinutes === 0) {
    clearSleepTimer();
    return;
  }

  startSleepTimer(seconds, selectedSleepMinutes === 0 ? "song" : "time");
}

function startSleepTimer(seconds, mode) {
  clearSleepTimer(false);
  sleepTimer.endsAt = Date.now() + seconds * 1000;
  sleepTimer.mode = mode;
  elements.sleepButton.classList.add("active");
  updateSleepLabel();

  sleepTimer.intervalId = window.setInterval(updateSleepLabel, 1000);
  sleepTimer.timeoutId = window.setTimeout(() => {
    elements.audio.pause();
    clearSleepTimer();
  }, seconds * 1000);
}

function clearSleepTimer(resetLabel = true) {
  window.clearTimeout(sleepTimer.timeoutId);
  window.clearInterval(sleepTimer.intervalId);
  sleepTimer = {
    timeoutId: null,
    intervalId: null,
    endsAt: null,
    mode: "off"
  };
  elements.sleepButton.classList.remove("active");
  if (resetLabel) {
    elements.sleepButton.textContent = "sleep";
  }
}

function updateSleepLabel() {
  if (!sleepTimer.endsAt) {
    return;
  }

  const remaining = Math.max(0, Math.ceil((sleepTimer.endsAt - Date.now()) / 1000));
  elements.sleepButton.textContent = `sleep:${formatTime(remaining)}`;
}

function showTrackInfo() {
  const selected = getSelectedTrack();
  if (!selected) {
    elements.trackAlbum.innerHTML = 'no track selected<span class="cursor"></span>';
    return;
  }

  elements.trackAlbum.innerHTML = `${selected.path}<span class="cursor"></span>`;
}

function createPlaylistNav(playlist) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "lib-item";
  button.classList.toggle("active", playlist.id === state.activePlaylistId);
  button.addEventListener("click", () => selectPlaylist(playlist.id, true));

  const icon = document.createElement("span");
  icon.className = "icon";
  icon.textContent = playlist.icon;

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = playlist.name;

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = String(playlist.trackIds.length);

  button.append(icon, name, badge);
  return button;
}

function createQueueItem(track, index) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "q-item";
  item.classList.toggle("current", track.id === state.selectedTrackId);
  item.addEventListener("click", () => selectTrack(track.id, true));

  const number = document.createElement("span");
  number.className = "q-num";
  number.textContent = String(index + 1).padStart(2, "0");

  const thumb = document.createElement("div");
  thumb.className = "q-thumb";
  if (track.coverUrl) {
    const image = document.createElement("img");
    image.src = track.coverUrl;
    image.alt = "";
    thumb.append(image);
  } else {
    thumb.textContent = "mp3";
  }

  const meta = document.createElement("div");
  meta.className = "q-meta";

  const title = document.createElement("div");
  title.className = "q-name";
  title.textContent = track.title;

  const row = document.createElement("div");
  row.className = "q-artist-dur";

  const artist = document.createElement("span");
  artist.textContent = compactArtist(track.artist);

  const duration = document.createElement("span");
  duration.className = "q-dur";
  duration.textContent = track.duration ? formatTime(track.duration) : "--:--";

  row.append(artist, duration);
  meta.append(title, row);
  item.append(number, thumb, meta);

  if (track.id === state.selectedTrackId) {
    const playingBars = document.createElement("div");
    playingBars.className = `playing-bars${elements.audio.paused ? " paused" : ""}`;
    playingBars.innerHTML = "<span></span><span></span><span></span>";
    item.append(playingBars);
  }

  return item;
}

function createPlaylistQueueItem(playlist) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "pl-item";
  item.classList.toggle("active", playlist.id === state.activePlaylistId);
  item.addEventListener("click", () => {
    if (playlist.id === "library") {
      selectPlaylist(playlist.id, false);
      return;
    }

    state.activePlaylistId = playlist.id;
    state.openPlaylistId = playlist.id;
    state.queueTab = "playlists";
    buildQueue();
    saveAndRender();
  });

  const icon = document.createElement("div");
  icon.className = "pl-icon";
  icon.textContent = playlist.id === "library" ? "*" : "#";

  const meta = document.createElement("div");
  meta.className = "pl-meta";

  const name = document.createElement("div");
  name.className = "pl-name";
  name.textContent = playlist.name;

  const count = document.createElement("div");
  count.className = "pl-count";
  count.textContent = `${playlist.trackIds.length} track${playlist.trackIds.length === 1 ? "" : "s"}`;

  meta.append(name, count);
  item.append(icon, meta);
  return item;
}

function createPlaylistTrackRow(track, playlist) {
  const isInPlaylist = playlist.trackIds.includes(track.id);
  const row = document.createElement("div");
  row.className = "playlist-track-row";
  row.classList.toggle("included", isInPlaylist);

  const thumb = document.createElement("button");
  thumb.type = "button";
  thumb.className = "q-thumb";
  thumb.addEventListener("click", () => selectTrack(track.id, true));
  if (track.coverUrl) {
    const image = document.createElement("img");
    image.src = track.coverUrl;
    image.alt = "";
    thumb.append(image);
  } else {
    thumb.textContent = "mp3";
  }

  const meta = document.createElement("button");
  meta.type = "button";
  meta.className = "playlist-track-meta";
  meta.addEventListener("click", () => selectTrack(track.id, true));

  const title = document.createElement("span");
  title.className = "playlist-track-title";
  title.textContent = track.title;

  const detail = document.createElement("span");
  detail.className = "playlist-track-detail";
  detail.textContent = track.artist || "local file";

  meta.append(title, detail);

  const action = document.createElement("button");
  action.type = "button";
  action.className = `track-toggle${isInPlaylist ? " remove" : ""}`;
  action.textContent = isInPlaylist ? "Remove" : "Add";
  action.addEventListener("click", () => {
    if (isInPlaylist) {
      removeTrackFromPlaylist(track.id, playlist.id);
    } else {
      addTrackToPlaylist(track.id, playlist.id);
    }
  });

  row.append(thumb, meta, action);
  return row;
}

function getVisibleTracks() {
  const searchTerm = elements.searchInput.value.trim().toLowerCase();
  if (!searchTerm) {
    return state.tracks;
  }

  return state.tracks.filter((track) =>
    `${track.title} ${track.artist} ${track.album}`.toLowerCase().includes(searchTerm)
  );
}

function getSelectedTrack() {
  return state.tracks.find((track) => track.id === state.selectedTrackId) ?? null;
}

function getQueueLabel() {
  if (state.activePlaylistId === "library") {
    return "library";
  }

  return state.playlists.find((playlist) => playlist.id === state.activePlaylistId)?.name ?? "library";
}

function updateVolumeVisual() {
  const percent = Number(elements.volumeSlider.value);
  elements.volumePercent.textContent = `${percent}%`;
  elements.volumeSlider.style.background = `linear-gradient(to right, var(--amber) ${percent}%, var(--s1) ${percent}%)`;
}

function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  elements.clock.textContent = `${hours}:${minutes}:${seconds}`;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }

  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function cleanTitle(name) {
  return name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function slugName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 42) || "track";
}

function getFolderName(filePath) {
  const parts = filePath.split(/[\\/]/).filter(Boolean);
  return parts.length > 1 ? parts.at(-2) : "local";
}

function compactArtist(artist) {
  if (!artist) {
    return "local";
  }

  const parts = artist.split(/\s+/).filter(Boolean);
  return parts.at(-1) ?? artist;
}
