import React, { useCallback, useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  PanResponder,
  Animated,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { usePlaylistStore } from '../store/playlistStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { useToastStore } from '../store/toastStore';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { RootStackParams } from '../navigation/AppNavigator';
import { Song } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { ChevronLeft, Music2, Play, Shuffle, Edit2 } from 'lucide-react-native';
import { PlaylistCover } from './PlaylistScreen';
import { EditPlaylistModal } from '../components/common/EditPlaylistModal';
import { MiniPlayer } from '../components/player/MiniPlayer';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration } from '../utils/formatTime';
import { SongItem } from '../components/songs/SongItem';

type Route = RouteProp<RootStackParams, 'PlaylistDetail'>;

const { width: SCREEN_W } = Dimensions.get('window');
const ITEM_HEIGHT = 64;

// ─── PlaylistDetailScreen ────────────────────────────────────────────────────

export function PlaylistDetailScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<Route>();
  const { playlistId, playlistName } = route.params;
  const { play } = usePlayer();
  const toast = useToastStore();

  const { getPlaylistSongs, playlists, removeSong, reorderPlaylistSongs } = usePlaylistStore();
  const { songs } = useLibraryStore();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isMiniPlayerVisible = usePlayerStore((s) => s.isMiniPlayerVisible);
  const [showEditModal, setShowEditModal] = useState(false);
  const [addSongModalVisible, setAddSongModalVisible] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const playlist = playlists.find((p) => p.id === playlistId);
  const name = playlist ? playlist.name : playlistName;
  const customArtwork = playlist ? playlist.artwork : undefined;

  const list = getPlaylistSongs(playlistId, songs);

  const handleOpenAddPlaylist = useCallback((song: Song) => {
    setSelectedSongId(song.id);
    setAddSongModalVisible(true);
  }, []);

  const handleShowOptions = useCallback((song: Song) => {
    setOptionsSong(song);
    setOptionsVisible(true);
  }, []);

  const handlePlay = useCallback(
    (song: Song) => {
      play(song, list, { type: 'playlist', label: name }, true);
    },
    [list, play, name],
  );

  const handlePlayAll = useCallback(() => {
    if (!list.length) return;
    play(list[0], list, { type: 'playlist', label: name }, true);
  }, [play, list, name]);

  const handleShuffleAll = useCallback(() => {
    if (!list.length) return;
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    const store = usePlayerStore.getState();
    if (store.shuffleMode === 'off') {
      store.toggleShuffle();
    }
    play(shuffled[0], shuffled, { type: 'playlist', label: name }, true);
  }, [play, list, name]);

  const handleRemoveFromPlaylist = useCallback(
    (song: Song) => {
      removeSong(playlistId, song.id);
      toast.show(`Removed "${song.title}" from playlist`);
    },
    [playlistId, removeSong, toast],
  );

  const totalDuration = list.reduce((sum, s) => sum + s.duration, 0);

  const formatPlaylistMetaDetail = (songCount: number, duration: number) => {
    if (songCount === 0) return 'No tracks';
    const mins = Math.round(duration / 60);
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    
    let timeLabel = '';
    if (hours > 0) {
      timeLabel = `${hours}h ${remainingMins}m`;
    } else {
      timeLabel = `${mins} ${mins === 1 ? 'min' : 'mins'}`;
    }
    return `${songCount} ${songCount === 1 ? 'track' : 'tracks'}  ·  ${timeLabel}`;
  };

  const renderHeader = () => (
    <View
      style={styles.headerContainer}
    >
      <View style={styles.coverWrapper}>
        <PlaylistCover
          songIds={list.map(s => s.id)}
          songs={songs}
          playlistName={name}
          customArtwork={customArtwork}
          size={160}
        />
      </View>
      
      <Text style={styles.playlistTitle} numberOfLines={2}>
        {name}
      </Text>
      
      <Text style={styles.playlistMeta}>
        {formatPlaylistMetaDetail(list.length, totalDuration)}
      </Text>

      {/* Removed actionIconsRow completely - moved to top bar */}

      {list.length > 0 && (
        <View style={styles.ribbon}>
          <TouchableOpacity
            style={styles.primaryPlayBtn}
            onPress={handlePlayAll}
            activeOpacity={0.8}
          >
            <Play size={16} color={Colors.background} fill={Colors.background} />
            <Text style={styles.primaryPlayTxt}>Play All</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryShuffleBtn}
            onPress={handleShuffleAll}
            activeOpacity={0.8}
          >
            <Shuffle size={16} color={Colors.accent} />
            <Text style={styles.secondaryShuffleTxt}>Shuffle</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeRoot}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => nav.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <ChevronLeft size={24} color={Colors.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.topBarTitle} numberOfLines={1}>
            {name}
          </Text>

          <TouchableOpacity
            onPress={() => setShowEditModal(true)}
            hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            style={styles.topRightBtn}
            activeOpacity={0.7}
          >
            <Edit2 size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {list.length === 0 ? (
          <View style={styles.emptyContainer}>
            {renderHeader()}
            <EmptyState
              icon={<Music2 size={44} color={Colors.textTertiary} />}
              title="We checked the shelves..."
              subtitle="But this playlist is currently empty. Add tracks from the library or search screens to get started."
            />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={list}
            keyExtractor={(item, i) => `${item.id}-${i}`}
            ListHeaderComponent={renderHeader}
            extraData={currentSong?.id}
            renderItem={({ item, index }) => (
              <SongItem
                song={item}
                isActive={currentSong?.id === item.id}
                onPress={() => handlePlay(item)}
                onShowOptions={handleShowOptions}
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews={false}
          />
        )}

        {isMiniPlayerVisible && (
          <View style={styles.miniPlayerContainer}>
            <MiniPlayer />
          </View>
        )}

        <EditPlaylistModal
          visible={showEditModal}
          playlistId={playlistId}
          onClose={() => setShowEditModal(false)}
        />
        {selectedSongId && (
          <AddToPlaylistModal
            visible={addSongModalVisible}
            songId={selectedSongId}
            onClose={() => {
              setAddSongModalVisible(false);
              setSelectedSongId(null);
            }}
          />
        )}

        <SongOptionsSheet
          visible={optionsVisible}
          song={optionsSong}
          onClose={() => {
            setOptionsVisible(false);
            setOptionsSong(null);
          }}
          onAddToPlaylist={handleOpenAddPlaylist}
          onRemoveFromPlaylist={handleRemoveFromPlaylist}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safeRoot: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.03)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  topRightBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    flex: 1,
  },
  headerContainer: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  coverWrapper: {
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    borderRadius: BorderRadius.xl,
    overflow: 'visible',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  playlistTitle: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  playlistMeta: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  ribbon: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
    paddingHorizontal: Spacing.md,
  },
  primaryPlayBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryPlayTxt: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.background,
  },
  secondaryShuffleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
  },
  secondaryShuffleTxt: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  list: {
    paddingBottom: 140,
  },
  emptyContainer: {
    flex: 1,
  },
  miniPlayerContainer: {
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
  },
});