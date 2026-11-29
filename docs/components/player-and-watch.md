# Components: player, watch, notes

## `src/components/player/`

- `Player` renders the video element and subtitle overlay with the pieces below, and wires up `useVideoPlayer`, `usePlayerHotkeys`, `useAudioTracks`, `useUnplayableAudio`, `useSubtitles`, `useSkipSegments` and `usePlaybackMilestones`. It opens paused unless `usePlayOnOpen` says otherwise.
- `PlayerControls` holds the seek bar with skip-segment marks, time, volume, speed, tracks, picture-in-picture, theater and fullscreen. It's memoized, and only the seek bar and clock read `VideoTimeContext`, so they alone update on each time tick.
- `TrackMenu` is the subtitle and audio track menu.
- `PictureInPictureNote` covers the stage while the video plays in picture-in-picture, with a "Bring it back" button.
- `PlaybackIndicator` shows the loading spinner while the video waits, or the big play and pause icon.
- `SkipSegmentButton` is the "Skip intro" or "Skip ending" button. It shows on its own with a draining bar while `isPrompting`. The bar's width is `promptRemaining`, set on each time update with a short transition, so it pauses, buffers, seeks and changes speed with the video. With reduced motion it stays full and still. After that it shows only with the player controls, or while the pointer rests on it. The `s` key skips the whole time.
- `EndCard` appears after an episode, offering replay and the next episode with an autoplay countdown, or a download if it isn't available. The countdown and "Play next" open the next episode already playing. It ends where the player controls begin (CSS anchor positioning on `--player-controls`), so fullscreen and the seek bar stay usable, and fullscreen carries over to the next episode. Once an episode ends the controls take the same dimmed background and the big play icon is hidden.
- `EpisodeUnavailable` offers a download when the episode isn't downloaded, and leaves fullscreen.
- `PlayerFileNotice` is the overlay `PlaybackError` and `UnplayableAudioNotice` share: a title, a message, the open-externally and show-in-folder actions, and any `extraActions`. It covers the controls and the stage, so only the keyboard can reach the video behind it.
- `PlaybackError` shows "Shiori can’t play this file".
- `UnplayableAudioNotice` shows "This episode has no sound in Shiori" when `useUnplayableAudio` finds no audio track the player can decode (usually Dolby or DTS), with a "Watch without sound" action. `PlaybackError` takes its place when the video can't play at all.
- `PlayerCrashMessage` is the `ErrorBoundary` fallback for the player, and leaves fullscreen.

## Others

- `watch/WatchActions` provides mark watched, previous and next episode, share, and show file in folder.
- `notes/Notes` provides per-episode notes: add, list and delete.
