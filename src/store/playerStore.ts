import { create } from 'zustand';
import { Song, ShuffleMode, RepeatMode, QueueSource } from '../types';
import TrackPlayer from 'react-native-track-player';

interface PlayerState {
  currentSong: Song | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  volume: number;
  queue: Song[];
  originalQueue: Song[];
  queueIndex: number;
  queueSource: QueueSource;
  shuffleMode: ShuffleMode;
  repeatMode: RepeatMode;
  isLoading: boolean;
  isMiniPlayerVisible: boolean;
  playbackRate: number;

  setCurrentSong: (s: Song | null) => void;
  setIsPlaying: (v: boolean) => void;
  setPosition: (v: number) => void;
  setDuration: (v: number) => void;
  setVolume: (v: number) => void;
  setLoading: (v: boolean) => void;
  setQueue: (songs: Song[], index?: number, source?: QueueSource) => void;
  setQueueIndex: (i: number) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  addToQueueNext: (song: Song) => void;
  addToQueueLast: (song: Song) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setMiniPlayerVisible: (v: boolean) => void;
  setPlaybackRate: (rate: number) => void;
}

const DEFAULT_SOURCE: QueueSource = { type: 'library', label: 'Library' };

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentSong: null,
  isPlaying: false,
  position: 0,
  duration: 0,
  volume: 1,
  queue: [],
  originalQueue: [],
  queueIndex: 0,
  queueSource: DEFAULT_SOURCE,
  shuffleMode: 'off',
  repeatMode: 'off',
  isLoading: false,
  isMiniPlayerVisible: false,
  playbackRate: 1.0,

  setCurrentSong: (s) => set({ currentSong: s }),
  setIsPlaying: (v) => set({ isPlaying: v }),
  setPosition: (v) => set({ position: v }),
  setDuration: (v) => set({ duration: v }),
  setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
  setLoading: (v) => set({ isLoading: v }),
  setMiniPlayerVisible: (v) => set({ isMiniPlayerVisible: v }),
  setPlaybackRate: (rate) => {
    set({ playbackRate: rate });
    TrackPlayer.setRate(rate).catch(() => {});
  },

  setQueue: (songs, index = 0, source = DEFAULT_SOURCE) => {
    const { shuffleMode } = get();
    if (shuffleMode === 'on') {
      const shuffled = [...songs].sort(() => Math.random() - 0.5);
      const playingSong = songs[index];
      if (playingSong) {
        const shuffledIndex = shuffled.findIndex(s => s.id === playingSong.id);
        if (shuffledIndex !== -1) {
          shuffled.splice(shuffledIndex, 1);
          shuffled.unshift(playingSong);
        }
      }
      set({
        queue: shuffled,
        originalQueue: songs,
        queueIndex: 0,
        currentSong: playingSong ?? null,
        queueSource: source,
        isMiniPlayerVisible: songs.length > 0,
        position: 0,
        duration: playingSong?.duration ?? 0,
      });
    } else {
      set({
        queue: songs,
        originalQueue: songs,
        queueIndex: index,
        currentSong: songs[index] ?? null,
        queueSource: source,
        isMiniPlayerVisible: songs.length > 0,
        position: 0,
        duration: songs[index]?.duration ?? 0,
      });
    }
  },

  setQueueIndex: (i) => {
    const { queue } = get();
    set({
      queueIndex: i,
      currentSong: queue[i] ?? null,
      position: 0,
      duration: queue[i]?.duration ?? 0,
    });
  },

  removeFromQueue: (index) => {
    const { queue, originalQueue, queueIndex } = get();
    if (queue.length === 0 || index < 0 || index >= queue.length) return;

    const removedSong = queue[index];
    const newQueue = queue.filter((_, i) => i !== index);
    const newOriginalQueue = originalQueue.filter((s) => s.id !== removedSong.id);

    let newIndex = queueIndex;
    if (index < queueIndex) {
      newIndex = queueIndex - 1;
    } else if (index === queueIndex) {
      // Removed current song — clamp to valid range
      newIndex = Math.min(queueIndex, newQueue.length - 1);
    }

    const newSong = newQueue[Math.max(0, newIndex)] ?? null;

    set({
      queue: newQueue,
      originalQueue: newOriginalQueue,
      queueIndex: Math.max(0, newIndex),
      currentSong: newSong,
      isMiniPlayerVisible: newQueue.length > 0,
    });

    if (index === queueIndex) {
      if (newQueue.length === 0) {
        TrackPlayer.stop().catch(() => {});
        set({ isPlaying: false, position: 0 });
      } else {
        // Lazy require to avoid circular dependency with AudioService
        const { AudioService } = require('../services/AudioService');
        AudioService.loadAndPlay(newSong).catch(() => {});
      }
    }
  },

  reorderQueue: (fromIndex, toIndex) => {
    const { queue, queueIndex } = get();
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex >= queue.length
    ) return;

    const newQueue = [...queue];
    const [moved] = newQueue.splice(fromIndex, 1);
    newQueue.splice(toIndex, 0, moved);

    // Track where the currently playing song ended up
    let newIndex = queueIndex;
    if (fromIndex === queueIndex) {
      newIndex = toIndex;
    } else if (fromIndex < queueIndex && toIndex >= queueIndex) {
      newIndex = queueIndex - 1;
    } else if (fromIndex > queueIndex && toIndex <= queueIndex) {
      newIndex = queueIndex + 1;
    }

    set({
      queue: newQueue,
      queueIndex: newIndex,
      currentSong: newQueue[newIndex] ?? null,
    });
  },

  addToQueueNext: (song: Song) => {
    const { queue, originalQueue, queueIndex } = get();
    const newQueue = [...queue];
    const newOriginal = [...originalQueue];
    
    if (newQueue.length === 0) {
      set({
        queue: [song],
        originalQueue: [song],
        queueIndex: 0,
        currentSong: song,
        isMiniPlayerVisible: true,
      });
    } else {
      newQueue.splice(queueIndex + 1, 0, song);
      
      const current = newQueue[queueIndex];
      const origIdx = current ? newOriginal.findIndex(s => s.id === current.id) : -1;
      if (origIdx !== -1) {
        newOriginal.splice(origIdx + 1, 0, song);
      } else {
        newOriginal.push(song);
      }
      
      set({ queue: newQueue, originalQueue: newOriginal, isMiniPlayerVisible: true });
    }
  },

  addToQueueLast: (song: Song) => {
    const { queue, originalQueue } = get();
    if (queue.length === 0) {
      set({
        queue: [song],
        originalQueue: [song],
        queueIndex: 0,
        currentSong: song,
        isMiniPlayerVisible: true,
      });
    } else {
      set({ 
        queue: [...queue, song], 
        originalQueue: [...originalQueue, song],
        isMiniPlayerVisible: true 
      });
    }
  },

  toggleShuffle: () => {
    const { shuffleMode, queue, originalQueue, queueIndex, currentSong } = get();
    if (shuffleMode === 'off') {
      const upcoming = queue.slice(queueIndex + 1);
      const shuffled = [...upcoming].sort(() => Math.random() - 0.5);
      const newQueue = [...queue.slice(0, queueIndex + 1), ...shuffled];
      set({
        shuffleMode: 'on',
        queue: newQueue,
        originalQueue: queue,
      });
    } else {
      if (currentSong && originalQueue.length > 0) {
        const originalIndex = originalQueue.findIndex(s => s.id === currentSong.id);
        if (originalIndex !== -1) {
          set({
            shuffleMode: 'off',
            queue: originalQueue,
            queueIndex: originalIndex,
          });
        } else {
          set({ shuffleMode: 'off' });
        }
      } else {
        set({ shuffleMode: 'off' });
      }
    }
  },

  cycleRepeat: () =>
    set((s) => {
      const order: RepeatMode[] = ['off', 'queue', 'track'];
      const next = order[(order.indexOf(s.repeatMode) + 1) % order.length];
      return { repeatMode: next };
    }),
}));