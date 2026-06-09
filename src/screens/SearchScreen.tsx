import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Keyboard,
  Image,
} from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { useSearch } from '../hooks/useSearch';
import { SongItem } from '../components/songs/SongItem';
import { EmptyState } from '../components/common/EmptyState';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { Song } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { Search, X, SearchX, Disc, Sparkles, Music } from 'lucide-react-native';

const staticInsets = initialWindowMetrics?.insets ?? { top: 0, bottom: 0, left: 0, right: 0 };
const staticTopInset = staticInsets.top > 0 ? staticInsets.top : 24;

export function SearchScreen() {
  const nav = useNavigation<any>();
  const { songs } = useLibraryStore();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const { play } = usePlayer();
  const { query, setQuery, results, clear } = useSearch(songs);
  const [isFocused, setIsFocused] = useState(false);
  const [addSongModalVisible, setAddSongModalVisible] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const inputRef = useRef<TextInput>(null);

  const handleOpenAddPlaylist = useCallback((song: Song) => {
    setSelectedSongId(song.id);
    setAddSongModalVisible(true);
  }, []);

  const handleShowOptions = useCallback((song: Song) => {
    setOptionsSong(song);
    setOptionsVisible(true);
  }, []);

  const hasQuery = query.trim().length > 0;

  // Browse Artists: Unique artists mapped to their first song with artwork
  const browseArtists = useMemo(() => {
    const artistMap = new Map<string, Song>();
    for (const s of songs) {
      if (s.artist && s.artist !== 'Unknown Artist' && !artistMap.has(s.artist)) {
        artistMap.set(s.artist, s);
        if (artistMap.size >= 6) break;
      }
    }
    return Array.from(artistMap.entries())
      .map(([artist, song]) => ({ artist, artwork: song.artwork }));
  }, [songs]);

  // Browse Albums: Unique albums mapped to their first song with artwork
  const browseAlbums = useMemo(() => {
    const albumMap = new Map<string, Song>();
    for (const s of songs) {
      if (s.album && s.album !== 'Unknown Album' && !albumMap.has(s.album)) {
        albumMap.set(s.album, s);
        if (albumMap.size >= 8) break;
      }
    }
    return Array.from(albumMap.entries())
      .map(([album, song]) => ({ album, artwork: song.artwork, artist: song.artist }));
  }, [songs]);

  const handlePlay = useCallback(
    (song: Song) => {
      Keyboard.dismiss();
      const queue = hasQuery && results.length > 0 ? results : songs;
      play(song, queue, { type: 'search', label: `Search: ${query}` }, true);
    },
    [results, songs, play, hasQuery, query],
  );

  const handleClear = useCallback(() => {
    clear();
    inputRef.current?.focus();
  }, [clear]);

  const handleSuggestionPress = useCallback((term: string) => {
    setQuery(term);
    setIsFocused(false);
    Keyboard.dismiss();
  }, [setQuery]);

  return (
    <View style={[styles.root, { paddingTop: staticTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
      </View>

      <View style={[
        styles.inputRow,
        isFocused && styles.inputRowFocused
      ]}>
        <Search size={18} color={isFocused ? Colors.accent : Colors.textTertiary} />
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Search tracks, artists, or albums..."
          placeholderTextColor={Colors.textTertiary}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="never"
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        {hasQuery && (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
            style={styles.clearBtn}
          >
            <X size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {!hasQuery ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.suggestionsContainer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Browse Artists */}
          {browseArtists.length > 0 && (
            <View style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <Sparkles size={16} color={Colors.accent} />
                <Text style={styles.sectionTitle}>Browse Artists</Text>
              </View>
              <View style={styles.artistList}>
                {browseArtists.map(item => (
                  <TouchableOpacity
                    key={item.artist}
                    style={styles.artistCard}
                    onPress={() => handleSuggestionPress(item.artist)}
                    activeOpacity={0.8}
                  >
                    {item.artwork ? (
                      <Image source={{ uri: item.artwork }} style={styles.artistAvatarImage} />
                    ) : (
                      <View style={styles.artistAvatar}>
                        <Text style={styles.artistLetter}>{item.artist[0].toUpperCase()}</Text>
                      </View>
                    )}
                    <Text style={styles.artistName} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Browse Albums */}
          {browseAlbums.length > 0 && (
            <View style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <Disc size={16} color={Colors.accent} />
                <Text style={styles.sectionTitle}>Browse Albums</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.albumScroll}
              >
                {browseAlbums.map(item => (
                  <TouchableOpacity
                    key={item.album}
                    style={styles.albumCard}
                    onPress={() => handleSuggestionPress(item.album)}
                    activeOpacity={0.8}
                  >
                    {item.artwork ? (
                      <Image source={{ uri: item.artwork }} style={styles.albumArt} />
                    ) : (
                      <View style={styles.albumArtFallback}>
                        <Music size={24} color={Colors.textTertiary} />
                      </View>
                    )}
                    <Text style={styles.albumTitle} numberOfLines={1}>
                      {item.album}
                    </Text>
                    <Text style={styles.albumArtist} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.emptyDivider} />
          <EmptyState
            icon={<Search size={38} color={Colors.textTertiary} />}
            title="Search your library"
            subtitle="Type or select a helper card to search local tracks instantly."
          />
        </ScrollView>
      ) : results.length === 0 ? (
        <View style={styles.zeroHitsContainer}>
          <EmptyState
            icon={<SearchX size={44} color={Colors.accentGlow} />}
            title="We searched all the stacks..."
            subtitle={`But we couldn't find anything matching "${query}". Try tweaking your spelling or check another keyword.`}
          />
        </View>
      ) : (
        <>
          <View style={styles.resultHeader}>
            <Text style={styles.resultCount}>
              Found {results.length} {results.length === 1 ? 'match' : 'matches'}
            </Text>
          </View>

          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <SongItem
                song={item}
                onPress={() => handlePlay(item)}
                isActive={currentSong?.id === item.id}
                onShowOptions={handleShowOptions}
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews={false}
          />
        </>
      )}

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
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    height: 52,
    gap: Spacing.sm,
  },
  inputRowFocused: {
    borderColor: Colors.accent,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    paddingVertical: 0,
    fontWeight: '600',
  },
  clearBtn: {
    padding: 6,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  suggestionsContainer: {
    paddingBottom: 140,
  },
  sectionWrap: {
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  artistList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    width: '47%',
    padding: 10,
    borderRadius: BorderRadius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  artistAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  artistLetter: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.accent,
  },
  artistName: {
    flex: 1,
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  albumScroll: {
    gap: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  albumCard: {
    width: 110,
    gap: 4,
  },
  albumArt: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
  },
  albumArtFallback: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  albumTitle: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  albumArtist: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  emptyDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginVertical: Spacing.lg,
    marginHorizontal: Spacing.lg,
  },
  zeroHitsContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  resultCount: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  list: {
    paddingBottom: 140,
  },
});