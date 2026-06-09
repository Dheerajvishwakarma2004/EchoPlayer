import React, { useState, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePlaylistStore } from '../store/playlistStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayer } from '../hooks/usePlayer';
import { usePlayerStore } from '../store/playerStore';
import { EmptyState } from '../components/common/EmptyState';
import { PlaylistOptionsSheet } from '../components/playlists/PlaylistOptionsSheet';
import { Song, Playlist } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { ListMusic, Plus, MoreVertical } from 'lucide-react-native';
import { EditPlaylistModal } from '../components/common/EditPlaylistModal';

// ─── Pure helpers (outside component) ────────────────────────────────────────

function formatPlaylistMeta(songCount: number, duration: number): string {
  if (songCount === 0) return 'Empty playlist';
  const mins = Math.round(duration / 60);
  const timeLabel =
    mins === 0
      ? 'under a minute'
      : `${mins} ${mins === 1 ? 'min' : 'mins'}`;
  return `${songCount} ${songCount === 1 ? 'track' : 'tracks'} · ${timeLabel}`;
}

function getGradientColors(name: string): readonly [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash % 360);
  const hue2 = (hue1 + 40) % 360;
  return [`hsl(${hue1}, 75%, 32%)`, `hsl(${hue2}, 65%, 18%)`] as const;
}

// ─── PlaylistCover ────────────────────────────────────────────────────────────

export interface PlaylistCoverProps {
  songIds: string[];
  songs: Song[];
  size?: number;
  playlistName: string;
  customArtwork?: string;
}

export const PlaylistCover = memo(function PlaylistCover({
  songIds,
  songs,
  size = 52,
  playlistName,
  customArtwork,
}: PlaylistCoverProps) {
  if (customArtwork) {
    return (
      <View style={[coverStyles.root, { width: size, height: size }]}>
        <Image
          source={{ uri: customArtwork }}
          style={{ width: '100%', height: '100%' }}
        />
      </View>
    );
  }

  const artworks = songIds
    .map((id) => songs.find((s) => s.id === id)?.artwork)
    .filter((art): art is string => !!art)
    .slice(0, 4);

  const colors = getGradientColors(playlistName);

  if (artworks.length === 0) {
    return (
      <View
        style={[
          coverStyles.root,
          {
            width: size,
            height: size,
            backgroundColor: colors[1],
            borderColor: colors[0] + '33',
          },
        ]}
      >
        <ListMusic size={size * 0.42} color={Colors.accent} />
      </View>
    );
  }

  if (artworks.length < 4) {
    return (
      <View style={[coverStyles.root, { width: size, height: size }]}>
        <Image
          source={{ uri: artworks[0] }}
          style={{ width: '100%', height: '100%' }}
        />
      </View>
    );
  }

  // 4-quadrant grid with 1px gap
  const sub = (size - 1) / 2;
  return (
    <View
      style={[
        coverStyles.root,
        {
          width: size,
          height: size,
          backgroundColor: Colors.border,
          gap: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
        },
      ]}
    >
      {artworks.map((uri, i) => (
        <Image key={`${uri}-${i}`} source={{ uri }} style={{ width: sub, height: sub }} />
      ))}
    </View>
  );
});

const coverStyles = StyleSheet.create({
  root: {
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceElevated,
  },
});

// ─── PlaylistRow — memoised row to prevent scroll-rerender thrash ─────────────

interface PlaylistRowProps {
  item: Playlist;
  songs: Song[];
  onPress: () => void;
  onOptions: () => void;
}

const PlaylistRow = memo(function PlaylistRow({
  item,
  songs,
  onPress,
  onOptions,
}: PlaylistRowProps) {
  const { totalDuration, songCount } = useMemo(() => {
    const matched = item.songIds
      .map((id) => songs.find((s) => s.id === id))
      .filter((s): s is Song => !!s);
    return {
      songCount: matched.length,
      totalDuration: matched.reduce((sum, s) => sum + s.duration, 0),
    };
  }, [item.songIds, songs]);

  return (
    <View style={styles.itemRow}>
      <TouchableOpacity
        style={styles.item}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <PlaylistCover
          songIds={item.songIds}
          songs={songs}
          playlistName={item.name}
          customArtwork={item.artwork}
          size={48}
        />
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={1} ellipsizeMode="tail">
            {item.name}
          </Text>
          <Text style={styles.itemCount}>
            {formatPlaylistMeta(songCount, totalDuration)}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onOptions}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={styles.delBtn}
      >
        <MoreVertical size={18} color={Colors.textTertiary} />
      </TouchableOpacity>
    </View>
  );
});

// ─── PlaylistScreen ───────────────────────────────────────────────────────────

export function PlaylistScreen() {
  const nav = useNavigation<any>();
  const { playlists, createPlaylist } = usePlaylistStore();
  const { songs } = useLibraryStore();
  const { play } = usePlayer();

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);

  const [optionsPlaylist, setOptionsPlaylist] = useState<Playlist | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const handleCreate = useCallback(async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    await createPlaylist(trimmed);
    setNewName('');
    setShowCreate(false);
  }, [newName, createPlaylist]);

  const handleDismiss = useCallback(() => {
    setShowCreate(false);
    setNewName('');
  }, []);

  const handlePlaylistOptions = useCallback((playlist: Playlist) => {
    setOptionsPlaylist(playlist);
    setOptionsVisible(true);
  }, []);

  const handleEditPlaylist = useCallback((playlist: Playlist) => {
    setEditingPlaylistId(playlist.id);
  }, []);

  const handlePlayPlaylist = useCallback((playlist: Playlist) => {
    const matchedSongs = playlist.songIds
      .map((id) => songs.find((s) => s.id === id))
      .filter((s): s is Song => !!s);
    if (matchedSongs.length === 0) return;
    play(matchedSongs[0], matchedSongs, { type: 'playlist', label: playlist.name }, true);
  }, [songs, play]);

  const handleShufflePlaylist = useCallback((playlist: Playlist) => {
    const matchedSongs = playlist.songIds
      .map((id) => songs.find((s) => s.id === id))
      .filter((s): s is Song => !!s);
    if (matchedSongs.length === 0) return;
    const shuffled = [...matchedSongs].sort(() => Math.random() - 0.5);
    const store = usePlayerStore.getState();
    if (store.shuffleMode === 'off') {
      store.toggleShuffle();
    }
    play(shuffled[0], shuffled, { type: 'playlist', label: playlist.name }, true);
  }, [songs, play]);

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Playlists</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowCreate(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.8}
        >
          <Plus size={19} color={Colors.background} />
        </TouchableOpacity>
      </View>

      {/* Create playlist modal */}
      <Modal
        visible={showCreate}
        transparent
        animationType="fade"
        onRequestClose={handleDismiss}
      >
        <Pressable style={styles.overlay} onPress={handleDismiss}>
          <Pressable style={styles.modal}>
            <Text style={styles.modalTitle}>New Playlist</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Give it a name..."
              placeholderTextColor={Colors.textTertiary}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleCreate}
              maxLength={60}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={handleDismiss}
              >
                <Text style={styles.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  styles.createBtn,
                  !newName.trim() && styles.createBtnDisabled,
                ]}
                onPress={handleCreate}
                disabled={!newName.trim()}
              >
                <Text style={styles.createTxt}>Create</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* List or empty state */}
      {playlists.length === 0 ? (
        <EmptyState
          icon={<ListMusic size={48} color={Colors.textTertiary} />}
          title="No playlists yet"
          subtitle="Organize your tracks into distinct vibes."
          action={{
            label: 'Create Playlist',
            onPress: () => setShowCreate(true),
          }}
        />
      ) : (
        <FlatList
          data={playlists}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={({ item }) => (
            <PlaylistRow
              item={item}
              songs={songs}
              onPress={() =>
                nav.navigate('PlaylistDetail', {
                  playlistId: item.id,
                  playlistName: item.name,
                })
              }
              onOptions={() => handlePlaylistOptions(item)}
            />
          )}
        />
      )}

      <EditPlaylistModal
        visible={editingPlaylistId !== null}
        playlistId={editingPlaylistId ?? ''}
        onClose={() => setEditingPlaylistId(null)}
      />

      <PlaylistOptionsSheet
        visible={optionsVisible}
        playlist={optionsPlaylist}
        onClose={() => {
          setOptionsVisible(false);
          setOptionsPlaylist(null);
        }}
        onEdit={handleEditPlaylist}
        onPlay={handlePlayPlaylist}
        onShuffle={handleShufflePlaylist}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingTop: Spacing.xs,
    paddingBottom: 120,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: Spacing.md,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.sm,
    paddingVertical: 14,
    gap: Spacing.md,
  },
  itemInfo: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  itemCount: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  delBtn: {
    padding: 10,
    marginLeft: Spacing.sm,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  modal: {
    width: '92%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.xl,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalInput: {
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: 'transparent',
  },
  cancelTxt: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: FontSize.base,
  },
  createBtn: {
    backgroundColor: Colors.accent,
  },
  createBtnDisabled: {
    opacity: 0.4,
  },
  createTxt: {
    color: Colors.background,
    fontWeight: '600',
    fontSize: FontSize.base,
  },
});