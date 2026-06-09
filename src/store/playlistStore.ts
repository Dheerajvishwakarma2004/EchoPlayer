import { create } from 'zustand';
import { Playlist, Song } from '../types';
import { StorageService } from '../services/StorageService';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { PLAYLIST_DIR } from '../utils/constants';

function getPlaylistDirUri(): string {
  const base = FileSystemLegacy.documentDirectory ?? '';
  const normalised = base.endsWith('/') ? base : base + '/';
  return normalised + PLAYLIST_DIR;
}

interface PlaylistState {
  playlists: Playlist[];

  loadPlaylists:    () => Promise<void>;
  createPlaylist:   (name: string) => Promise<Playlist>;
  deletePlaylist:   (id: string) => void;
  renamePlaylist:   (id: string, name: string) => void;
  setPlaylistArtwork:(id: string, artworkUri: string | undefined) => void;
  addSong:          (playlistId: string, songId: string) => void;
  removeSong:       (playlistId: string, songId: string) => void;
  updatePlaylistSongs: (playlistId: string, songIds: string[]) => void;
  getPlaylistSongs: (playlistId: string, allSongs: Song[]) => Song[];
  reorderPlaylistSongs: (playlistId: string, fromIndex: number, toIndex: number) => void;
}

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],

  loadPlaylists: async () => {
    const playlists = await StorageService.loadPlaylists();
    set({ playlists });
  },

  createPlaylist: async (name) => {
    const p: Playlist = {
      id:        Date.now().toString(),
      name:      name.trim(),
      songIds:   [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const updated = [...get().playlists, p];
    set({ playlists: updated });
    await StorageService.savePlaylists(updated);
    return p;
  },

  deletePlaylist: (id) => {
    const playlist = get().playlists.find((p) => p.id === id);
    if (playlist?.artwork) {
      const playlistDirUri = getPlaylistDirUri();
      if (playlist.artwork.startsWith(playlistDirUri)) {
        FileSystemLegacy.deleteAsync(playlist.artwork, { idempotent: true }).catch(() => {});
      }
    }

    const updated = get().playlists.filter((p) => p.id !== id);
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  renamePlaylist: (id, name) => {
    const updated = get().playlists.map((p) =>
      p.id === id ? { ...p, name, updatedAt: Date.now() } : p,
    );
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  setPlaylistArtwork: (id, artworkUri) => {
    const playlist = get().playlists.find((p) => p.id === id);
    if (playlist?.artwork && playlist.artwork !== artworkUri) {
      const playlistDirUri = getPlaylistDirUri();
      if (playlist.artwork.startsWith(playlistDirUri)) {
        FileSystemLegacy.deleteAsync(playlist.artwork, { idempotent: true }).catch(() => {});
      }
    }

    const updated = get().playlists.map((p) =>
      p.id === id ? { ...p, artwork: artworkUri, updatedAt: Date.now() } : p,
    );
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  addSong: (playlistId, songId) => {
    const updated = get().playlists.map((p) => {
      if (p.id !== playlistId || p.songIds.includes(songId)) return p;
      return {
        ...p,
        songIds:   [...p.songIds, songId],
        updatedAt: Date.now(),
      };
    });
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  removeSong: (playlistId, songId) => {
    const updated = get().playlists.map((p) =>
      p.id === playlistId
        ? {
            ...p,
            songIds:   p.songIds.filter((id) => id !== songId),
            updatedAt: Date.now(),
          }
        : p,
    );
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  updatePlaylistSongs: (playlistId, songIds) => {
    const updated = get().playlists.map((p) =>
      p.id === playlistId
        ? {
            ...p,
            songIds,
            updatedAt: Date.now(),
          }
        : p
    );
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },

  getPlaylistSongs: (playlistId, allSongs) => {
    const playlist = get().playlists.find((p) => p.id === playlistId);
    if (!playlist) return [];
    return playlist.songIds
      .map((id) => allSongs.find((s) => s.id === id))
      .filter((s): s is Song => s !== undefined);
  },

  reorderPlaylistSongs: (playlistId, fromIndex, toIndex) => {
    const updated = get().playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const newSongIds = [...p.songIds];
      const [moved] = newSongIds.splice(fromIndex, 1);
      newSongIds.splice(toIndex, 0, moved);
      return { ...p, songIds: newSongIds, updatedAt: Date.now() };
    });
    set({ playlists: updated });
    StorageService.savePlaylists(updated);
  },
}));