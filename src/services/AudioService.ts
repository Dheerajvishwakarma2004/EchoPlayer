import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability,
  Event,
  State,
} from 'react-native-track-player';
import { Song } from '../types';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { usePlayerStore } from '../store/playerStore';

export type PlaybackStatusCallback = (status: {
  isPlaying: boolean;
  position: number;
  duration: number;
  isBuffering: boolean;
}) => void;

class AudioServiceClass {
  private currentSong: Song | null = null;
  private onStatusChange: PlaybackStatusCallback | null = null;
  private _isPlaying: boolean = false;

  // Seek smoothing — prevents UI jitter while TrackPlayer catches up
  private lastSeekTime = 0;
  private seekPosition = 0;
  private readonly SEEK_SETTLE_MS = 1200;
  private progressInterval: ReturnType<typeof setInterval> | null = null;

  // Exposed so PlaybackService can wire up remote control callbacks
  public onNext: (() => void) | null = null;
  public onPrevious: (() => void) | null = null;
  public onTrackEnd: (() => void) | null = null;
  private hasHandledEnd: boolean = false;

  // ─── Init ────────────────────────────────────────────────────────────────

  async init(): Promise<void> {
    try {
      try {
        await TrackPlayer.setupPlayer({
          // Android: keep audio focus across app backgrounding
          autoHandleInterruptions: true,
        });
      } catch {
        // Player already set up — safe to ignore
      }

      await TrackPlayer.updateOptions({
        android: {
          appKilledPlaybackBehavior:
            AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
        },
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
          Capability.SeekTo,
        ],
        compactCapabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.SkipToNext,
          Capability.SkipToPrevious,
        ],
        // Native progress event fires every second — replaces our manual poll
        progressUpdateEventInterval: 1,
      });

      // ── Unified Progress & State Polling ──────────────────────────────────
      // TrackPlayer v4 native events can occasionally drop or stall (especially
      // if getProgress is called inside the listener). A unified 500ms JS polling
      // loop guarantees bulletproof synchronization for the UI.
      if (this.progressInterval) clearInterval(this.progressInterval);
      this.progressInterval = setInterval(async () => {
        if (!this.onStatusChange) return;

        try {
          const [progress, status] = await Promise.all([
            TrackPlayer.getProgress(),
            TrackPlayer.getPlaybackState()
          ]);
          
          const isPlaying =
            status.state === State.Playing ||
            status.state === State.Buffering ||
            status.state === State.Loading;
            
          const isBuffering =
            status.state === State.Buffering ||
            status.state === State.Loading;

          this._isPlaying = isPlaying;

          // Track end detection
          if (status.state === State.Ended && !this.hasHandledEnd) {
            this.hasHandledEnd = true;
            if (this.onTrackEnd) {
              this.onTrackEnd();
            }
          }

          const timeSinceSeek = Date.now() - this.lastSeekTime;
          if (timeSinceSeek < this.SEEK_SETTLE_MS) return;

          this.onStatusChange({
            isPlaying,
            position: progress.position,
            duration: progress.duration,
            isBuffering,
          });
        } catch {
          // Ignore polling errors
        }
      }, 500);
    } catch (e) {
      console.warn('[AudioService] Failed to initialize TrackPlayer:', e);
    }
  }

  // ─── Callback registration ───────────────────────────────────────────────

  setStatusCallback(cb: PlaybackStatusCallback): void {
    this.onStatusChange = cb;
  }

  // ─── Playback control ────────────────────────────────────────────────────

  async loadAndPlay(song: Song): Promise<void> {
    try {
      if (song.uri.startsWith('file://')) {
        const info = await FileSystemLegacy.getInfoAsync(song.uri);
        if (!info.exists) {
          throw new Error(`Audio file not found: ${song.title}`);
        }
      }

      await TrackPlayer.reset();
      this.hasHandledEnd = false;
      this.currentSong = song;

      await TrackPlayer.add({
        id: song.id,
        url: song.uri,
        title: song.title,
        artist: song.artist,
        artwork: song.artwork,
        duration: song.duration,
      });

      await TrackPlayer.play();

      // Apply the active playback rate
      try {
        const rate = usePlayerStore.getState().playbackRate;
        await TrackPlayer.setRate(rate);
      } catch (rateErr) {
        console.warn('[AudioService] Failed to set playback rate', rateErr);
      }
    } catch (e) {
      console.error('[AudioService] loadAndPlay error', e);
      throw e;
    }
  }

  async play(): Promise<void> {
    try {
      await TrackPlayer.play();
    } catch (e) {
      console.error('[AudioService] play error', e);
      throw e;
    }
  }

  async pause(): Promise<void> {
    try {
      await TrackPlayer.pause();
    } catch (e) {
      console.error('[AudioService] pause error', e);
      throw e;
    }
  }

  async togglePlayPause(): Promise<void> {
    const status = await TrackPlayer.getPlaybackState();
    const isPlaying =
      status.state === State.Playing ||
      status.state === State.Buffering ||
      status.state === State.Loading;

    if (isPlaying) {
      await this.pause();
    } else {
      await this.play();
    }
  }

  async seekTo(seconds: number): Promise<void> {
    try {
      // Record seek intent so ProgressUpdated doesn't snap back
      this.lastSeekTime = Date.now();
      this.seekPosition = seconds;
      await TrackPlayer.seekTo(seconds);
    } catch (e) {
      console.error('[AudioService] seekTo error', e);
      throw e;
    }
  }

  async setVolume(vol: number): Promise<void> {
    try {
      await TrackPlayer.setVolume(Math.max(0, Math.min(1, vol)));
    } catch (e) {
      console.error('[AudioService] setVolume error', e);
      throw e;
    }
  }

  async setRate(rate: number): Promise<void> {
    try {
      await TrackPlayer.setRate(rate);
    } catch (e) {
      console.error('[AudioService] setRate error', e);
      throw e;
    }
  }

  async stop(): Promise<void> {
    try {
      await TrackPlayer.stop();
      this.currentSong = null;
    } catch (e) {
      console.error('[AudioService] stop error', e);
      throw e;
    }
  }

  getCurrentSong(): Song | null {
    return this.currentSong;
  }
}

export const AudioService = new AudioServiceClass();