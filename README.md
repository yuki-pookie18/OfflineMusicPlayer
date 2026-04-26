# MusicPlayer

An offline Electron MP3 player built with HTML, CSS, and JavaScript. The UI is styled like a compact Arch/Linux terminal music app with a translucent Aura/Dracula-inspired palette, pane-based layout, ASCII vinyl art, and smooth low-key animations.

## Features

- Local MP3 imports through the desktop file picker
- Local picture imports for album covers
- Playlists
- Sleep timer
- Shuffle and repeat modes
- Persistent library using browser storage
- Dark mocha, Arch-inspired terminal UI with smooth animations
- Custom desktop titlebar and bottom status bar controls

## Run

```bash
npm install
npm start
```

Your music files and cover images are not copied into the project. The app stores local file paths so it can play them again from this machine.
