import { useEffect, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { AudioService } from '../services/AudioService';
import { Song, QueueSource } from '../types';
import { navigate } from '../utils/navigationRef';

let audioInitialised = false;

export function usePlayerSetup() {
  useEffect(() => {
    if (audioInitialised) return;
    audioInitialised = true;

    AudioService.init().catch(console.warn);

    AudioService.setStatusCallback((status) => {
      const store = usePlayerStore.getState();
      store.setIsPlaying(status.isPlaying);
      store.setPosition(status.position);
      if (status.duration > 0) store.setDuration(status.duration);
      store.setLoading(status.isBuffering);
    });

    const appStateSub = AppState.addEventListener(
      'change',
      (_state: AppStateStatus) => { },
    );

    return () => {
      appStateSub.remove();
    };
  }, []);
}

export function usePlayer() {
  const store = usePlayerStore();
  const lib = useLibraryStore();

  const play = useCallback(
    async (song: Song, queue: Song[] = [], source?: QueueSource, navigateToPlayer?: boolean) => {
      const q = queue.length > 0 ? queue : [song];
      const index = Math.max(q.findIndex((s) => s.id === song.id), 0);

      store.setQueue(q, index, source ?? { type: 'library', label: 'Library' });
      store.setLoading(true);

      try {
        await AudioService.loadAndPlay(song);
        store.setLoading(false);
      } catch (err: any) {
        store.setLoading(false);
        const { showCustomAlert } = require('../store/alertStore');
        showCustomAlert(
          'Cannot Play',
          err?.message?.includes('not found')
            ? `"${song.title}" could not be found. The file may have been moved or deleted. Try rescanning in Settings.`
            : `Failed to play "${song.title}".`,
          [{ text: 'OK', style: 'default' }]
        );
        return;
      }

      lib.addToRecent(song);
      lib.incrementPlayCount(song.id);

      if (navigateToPlayer) {
        navigate('Player');
      }
    },
    [store, lib],
  );

  const togglePlay = useCallback(async () => {
    await AudioService.togglePlayPause();
  }, []);

  const next = useCallback(async () => {
    const { queue, queueIndex } = store;
    if (queue.length === 0) return;

    const nextIndex = (queueIndex + 1) % queue.length;

    const nextSong = queue[nextIndex];
    store.setQueueIndex(nextIndex);
    store.setLoading(true);

    try {
      await AudioService.loadAndPlay(nextSong);
      store.setLoading(false);
    } catch {
      store.setLoading(false);
      return;
    }

    lib.addToRecent(nextSong);
    lib.incrementPlayCount(nextSong.id);
  }, [store, lib]);

  const previous = useCallback(async () => {
    const { queue, queueIndex, position } = store;
    if (queue.length === 0) return;

    if (position > 3) {
      await AudioService.seekTo(0);
      store.setPosition(0);
      return;
    }

    const prevIndex = queueIndex === 0 ? queue.length - 1 : queueIndex - 1;
    const prevSong = queue[prevIndex];

    store.setQueueIndex(prevIndex);
    store.setLoading(true);

    try {
      await AudioService.loadAndPlay(prevSong);
      store.setLoading(false);
    } catch {
      store.setLoading(false);
      return;
    }

    lib.addToRecent(prevSong);
    lib.incrementPlayCount(prevSong.id);
  }, [store, lib]);

  const seekTo = useCallback(
    async (pos: number) => {
      await AudioService.seekTo(pos);
      store.setPosition(pos);
    },
    [store],
  );

  useEffect(() => {
    AudioService.onNext = next;
    AudioService.onPrevious = previous;
  }, [next, previous]);

  const toggleShuffle = useCallback(() => store.toggleShuffle(), [store]);
  const cycleRepeat = useCallback(() => store.cycleRepeat(), [store]);

  return {
    currentSong: store.currentSong,
    isPlaying: store.isPlaying,
    position: store.position,
    duration: store.duration,
    isLoading: store.isLoading,
    queue: store.queue,
    queueIndex: store.queueIndex,
    queueSource: store.queueSource,
    shuffleMode: store.shuffleMode,
    repeatMode: store.repeatMode,
    isMiniPlayerVisible: store.isMiniPlayerVisible,
    play,
    togglePlay,
    next,
    previous,
    seekTo,
    toggleShuffle,
    cycleRepeat,
  };
}