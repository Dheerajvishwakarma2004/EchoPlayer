import TrackPlayer, { Event } from 'react-native-track-player';
import { AudioService } from './AudioService';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';

/**
 * Auto-advance to the next track respecting shuffle and repeat modes.
 *
 * This is the ONE AND ONLY place track-end auto-advance is triggered.
 * It must NOT be called from usePlayer.ts or AudioService.ts to avoid
 * double-firing (double play count, double recent entry, race conditions).
 */
function globalAutoNext(): void {
  const {
    queue,
    queueIndex,
    repeatMode,
    shuffleMode,
    setIsPlaying,
    setQueueIndex,
  } = usePlayerStore.getState();

  const lib = useLibraryStore.getState();

  if (queue.length === 0) return;

  // ── Repeat single track ──────────────────────────────────────────────────
  if (repeatMode === 'track') {
    AudioService.seekTo(0)
      .then(() => AudioService.play())
      .catch(console.warn);
    return;
  }

  // ── Determine next index ─────────────────────────────────────────────────
  let nextIndex: number;

  if (shuffleMode === 'on') {
    // Pick a random track — avoid replaying the same one if queue > 1
    do {
      nextIndex = Math.floor(Math.random() * queue.length);
    } while (queue.length > 1 && nextIndex === queueIndex);
  } else {
    nextIndex = queueIndex + 1;

    if (nextIndex >= queue.length) {
      if (repeatMode === 'queue') {
        nextIndex = 0;
      } else {
        // End of queue, no repeat — stop playback
        setIsPlaying(false);
        return;
      }
    }
  }

  const nextSong = queue[nextIndex];
  setQueueIndex(nextIndex);

  AudioService.loadAndPlay(nextSong)
    .then(() => {
      lib.addToRecent(nextSong);
      lib.incrementPlayCount(nextSong.id);
    })
    .catch(() => setIsPlaying(false));
}

/**
 * Go back to the previous track.
 * If current position > 3 seconds, restart the current track instead.
 */
function globalPrevious(): void {
  const {
    queue,
    queueIndex,
    position,
    setIsPlaying,
    setQueueIndex,
  } = usePlayerStore.getState();

  const lib = useLibraryStore.getState();

  if (queue.length === 0) return;

  // Restart current track if more than 3 seconds in
  if (position > 3) {
    AudioService.seekTo(0).catch(console.warn);
    return;
  }

  const prevIndex = queueIndex === 0 ? queue.length - 1 : queueIndex - 1;
  const prevSong = queue[prevIndex];

  setQueueIndex(prevIndex);

  AudioService.loadAndPlay(prevSong)
    .then(() => {
      lib.addToRecent(prevSong);
      lib.incrementPlayCount(prevSong.id);
    })
    .catch(() => setIsPlaying(false));
}

// ─── Remote event handlers ────────────────────────────────────────────────────

export const PlaybackService = async function () {
  console.log('[PlaybackService] Registering remote event listeners...');

  TrackPlayer.addEventListener(Event.RemotePlay, async () => {
    try {
      await TrackPlayer.play();
    } catch (e) {
      console.warn('[PlaybackService] RemotePlay error', e);
    }
  });

  TrackPlayer.addEventListener(Event.RemotePause, async () => {
    try {
      await TrackPlayer.pause();
    } catch (e) {
      console.warn('[PlaybackService] RemotePause error', e);
    }
  });

  TrackPlayer.addEventListener(Event.RemoteNext, () => {
    // Use AudioService.onNext so the hook's next() is called
    // (which handles store updates like setQueueIndex)
    if (AudioService.onNext) {
      AudioService.onNext();
    } else {
      globalAutoNext();
    }
  });

  TrackPlayer.addEventListener(Event.RemotePrevious, () => {
    if (AudioService.onPrevious) {
      AudioService.onPrevious();
    } else {
      globalPrevious();
    }
  });

  TrackPlayer.addEventListener(Event.RemoteSeek, async (event) => {
    try {
      await AudioService.seekTo(event.position);
    } catch (e) {
      console.warn('[PlaybackService] RemoteSeek error', e);
    }
  });

  // ── Track end: SINGLE point of auto-advance ──────────────────────────────
  // We use AudioService.onTrackEnd (which polls for State.Ended) because
  // TrackPlayer v4's PlaybackQueueEnded event is known to be unreliable
  // on Android. This completely prevents double-skipping.
  AudioService.onTrackEnd = () => {
    console.log('[PlaybackService] Track ended (polled) — auto advancing...');
    globalAutoNext();
  };
};