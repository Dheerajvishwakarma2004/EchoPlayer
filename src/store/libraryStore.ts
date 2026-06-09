import { create } from 'zustand';
import { Song } from '../types';
import { StorageService } from '../services/StorageService';
import { MediaScanner } from '../services/MediaScanner';
import { MAX_RECENTLY_PLAYED } from '../utils/constants';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { usePlaylistStore } from './playlistStore';

interface LibraryState {
  songs: Song[];
  favorites: Set<string>;
  recentlyPlayed: Song[];
  mostPlayed: Map<string, number>;
  isScanning: boolean;
  hasPermission: boolean;

  setSongs: (s: Song[]) => void;
  setScanning: (v: boolean) => void;
  setPermission: (v: boolean) => void;
  setFavorites: (f: Set<string>) => void;
  setRecentlyPlayed: (s: Song[]) => void;
  setMostPlayed: (m: Map<string, number>) => void;

  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  getFavoriteSongs: () => Song[];
  addToRecent: (song: Song) => void;
  incrementPlayCount: (id: string) => void;
  getMostPlayedSongs: (limit?: number) => Song[];
  syncSongs: () => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
  sortMode: 'title' | 'artist' | 'album' | 'dateAdded' | 'duration';
  setSortMode: (mode: 'title' | 'artist' | 'album' | 'dateAdded' | 'duration') => void;
  getSortedSongs: () => Song[];
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  songs: [],
  favorites: new Set(),
  recentlyPlayed: [],
  mostPlayed: new Map(),
  isScanning: false,
  hasPermission: false,
  sortMode: 'title',

  // ── Setters ───────────────────────────────────────────────────────────────

  setSongs: (songs) => set({ songs }),
  setScanning: (v) => set({ isScanning: v }),
  setPermission: (v) => set({ hasPermission: v }),
  setFavorites: (f) => set({ favorites: f }),
  setRecentlyPlayed: (songs) => set({ recentlyPlayed: songs }),
  setMostPlayed: (m) => set({ mostPlayed: m }),
  setSortMode: (mode) => set({ sortMode: mode }),

  // ── Favorites ─────────────────────────────────────────────────────────────

  toggleFavorite: (id) => {
    const next = new Set(get().favorites);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    set({ favorites: next });
    StorageService.saveFavorites([...next]);
  },

  isFavorite: (id) => get().favorites.has(id),

  getFavoriteSongs: () => {
    const { songs, favorites } = get();
    return songs.filter((s) => favorites.has(s.id));
  },

  // ── Recently played ───────────────────────────────────────────────────────

  addToRecent: (song) => {
    const filtered = get().recentlyPlayed.filter((s) => s.id !== song.id);
    const updated = [song, ...filtered].slice(0, MAX_RECENTLY_PLAYED);
    set({ recentlyPlayed: updated });
    StorageService.saveRecent(updated);
  },

  // ── Play counts ───────────────────────────────────────────────────────────

  incrementPlayCount: (id) => {
    const next = new Map(get().mostPlayed);
    next.set(id, (next.get(id) ?? 0) + 1);
    set({ mostPlayed: next });
    StorageService.saveMostPlayed(Object.fromEntries(next));
  },

  /**
   * Returns the top `limit` most-played songs.
   * Reads fresh state on every call — safe to call outside useMemo
   * because Zustand's selector subscription handles re-renders.
   */
  getMostPlayedSongs: (limit = 10) => {
    const { songs, mostPlayed } = get();
    return [...songs]
      .filter((s) => mostPlayed.has(s.id))
      .sort(
        (a, b) =>
          (mostPlayed.get(b.id) ?? 0) - (mostPlayed.get(a.id) ?? 0),
      )
      .slice(0, limit);
  },

  // ── Library sync ──────────────────────────────────────────────────────────

  syncSongs: async () => {
    // Guard: skip if already scanning
    if (get().isScanning) return;

    set({ isScanning: true });
    try {
      const songs = await MediaScanner.scanSongs();
      set({ songs });
      await StorageService.saveSongs(songs);
    } catch (e) {
      console.warn('[LibraryStore] Background sync failed', e);
    } finally {
      set({ isScanning: false });
    }
  },

  // ── Delete song ───────────────────────────────────────────────────────────

  deleteSong: async (id: string) => {
    const song = get().songs.find((s) => s.id === id);
    if (!song) return;

    // Attempt to delete the physical file — non-fatal if it fails
    try {
      if (song.uri.startsWith('content://')) {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.deleteAssetsAsync([song.id]);
        }
      } else if (song.uri.startsWith('file://')) {
        const fileInfo = await FileSystemLegacy.getInfoAsync(song.uri);
        if (fileInfo.exists) {
          await FileSystemLegacy.deleteAsync(song.uri);
        }
      }
    } catch (e) {
      console.warn(
        '[LibraryStore] Physical file deletion failed — removing from lists anyway',
        e,
      );
    }

    // Build updated collections
    const updatedSongs = get().songs.filter((s) => s.id !== id);
    const updatedRecent = get().recentlyPlayed.filter((s) => s.id !== id);
    const updatedFavorites = new Set(get().favorites);
    updatedFavorites.delete(id);

    const updatedMostPlayed = new Map(get().mostPlayed);
    updatedMostPlayed.delete(id);

    // Atomic state update
    set({
      songs: updatedSongs,
      recentlyPlayed: updatedRecent,
      favorites: updatedFavorites,
      mostPlayed: updatedMostPlayed,
    });

    // Persist all changes in parallel
    await Promise.all([
      StorageService.saveSongs(updatedSongs),
      StorageService.saveRecent(updatedRecent),
      StorageService.saveFavorites([...updatedFavorites]),
      StorageService.saveMostPlayed(Object.fromEntries(updatedMostPlayed)),
    ]);

    // Remove song from all playlists atomically
    try {
      const playlistStore = usePlaylistStore.getState();
      const updatedPlaylists = playlistStore.playlists.map((pl) => ({
        ...pl,
        songIds: pl.songIds.filter((sid) => sid !== id),
      }));
      usePlaylistStore.setState({ playlists: updatedPlaylists });
      await StorageService.savePlaylists(updatedPlaylists);
    } catch (e) {
      console.warn('[LibraryStore] Failed to clean playlists after delete', e);
    }
  },

  getSortedSongs: () => {
    const { songs, sortMode } = get();
    return [...songs].sort((a, b) => {
      switch (sortMode) {
        case 'artist':
          return (a.artist ?? '').localeCompare(b.artist ?? '');
        case 'album':
          return (a.album ?? '').localeCompare(b.album ?? '');
        case 'dateAdded':
          return b.dateAdded - a.dateAdded;
        case 'duration':
          return b.duration - a.duration;
        default:
          return (a.title ?? '').toLowerCase().localeCompare((b.title ?? '').toLowerCase());
      }
    });
  },
}));