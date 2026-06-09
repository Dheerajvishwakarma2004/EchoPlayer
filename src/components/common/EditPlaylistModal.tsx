import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { usePlaylistStore } from '../../store/playlistStore';
import { useLibraryStore } from '../../store/libraryStore';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { X, Camera, Check, Music } from 'lucide-react-native';
import { PlaylistCover } from '../../screens/PlaylistScreen';
import { PLAYLIST_DIR } from '../../utils/constants';

interface Props {
  visible: boolean;
  playlistId: string;
  onClose: () => void;
}

/**
 * Returns the normalised, guaranteed-trailing-slash path to the
 * playlist covers directory inside documentDirectory.
 * Building it here (rather than at module level) ensures
 * FileSystemLegacy.documentDirectory is already populated by Expo.
 */
function getPlaylistDirUri(): string {
  const base = FileSystemLegacy.documentDirectory ?? '';
  const normalised = base.endsWith('/') ? base : base + '/';
  return normalised + PLAYLIST_DIR;
}

/**
 * Verify that a URI points to a file that actually exists on disk.
 * Returns the URI if valid, or undefined if the file is missing/empty.
 */
async function verifyFileUri(uri: string | undefined): Promise<string | undefined> {
  if (!uri) return undefined;
  // Skip verification for picker temp URIs — they are always fresh
  if (!uri.startsWith('file://') && !uri.startsWith('/')) return uri;
  try {
    const info = await FileSystemLegacy.getInfoAsync(uri);
    if (info.exists && (info as any).size > 0) return uri;
    console.warn('[EditPlaylistModal] Stored artwork file missing or empty:', uri);
    return undefined;
  } catch {
    return undefined;
  }
}

export function EditPlaylistModal({ visible, playlistId, onClose }: Props) {
  const { playlists, renamePlaylist, setPlaylistArtwork, updatePlaylistSongs } =
    usePlaylistStore();
  const { songs } = useLibraryStore();

  const playlist = playlists.find((p) => p.id === playlistId);

  const [name, setName] = useState('');
  const [artwork, setArtwork] = useState<string | undefined>(undefined);
  const [artworkVerified, setArtworkVerified] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!playlist || !visible) return;

    setName(playlist.name);
    setSelectedSongIds(playlist.songIds);
    setSearchQuery('');
    setArtworkVerified(false);

    // Verify the stored artwork file actually exists before showing it.
    // If the file is missing (e.g. app reinstall, storage migration) we
    // gracefully fall back to the auto-generated cover.
    verifyFileUri(playlist.artwork).then((verified) => {
      setArtwork(verified);
      setArtworkVerified(true);
    });
  }, [playlist, visible]);

  if (!playlist) return null;

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert('Permission to access camera roll is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      // Store the picker's temp URI — it will be copied to permanent
      // storage in handleSave() before the modal closes.
      setArtwork(result.assets[0].uri);
    }
  };

  const handleToggleSong = (songId: string) => {
    setSelectedSongIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId],
    );
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const playlistDirUri = getPlaylistDirUri();
    let finalArtwork = artwork;

    // Only copy if the user picked a NEW image (temp URI differs from stored)
    const isNewImage =
      artwork &&
      artwork !== playlist.artwork &&
      !artwork.startsWith(playlistDirUri);

    if (isNewImage && artwork) {
      try {
        // Ensure the playlists directory exists
        const dirInfo = await FileSystemLegacy.getInfoAsync(playlistDirUri);
        if (!dirInfo.exists) {
          await FileSystemLegacy.makeDirectoryAsync(playlistDirUri, {
            intermediates: true,
          });
        }

        const extension = artwork.split('.').pop()?.split('?')[0] || 'jpg';
        const filename = `playlist_${playlistId}_${Date.now()}.${extension}`;
        const destUri = playlistDirUri + filename;

        await FileSystemLegacy.copyAsync({ from: artwork, to: destUri });

        // Verify the copy succeeded
        const copyInfo = await FileSystemLegacy.getInfoAsync(destUri);
        if (!copyInfo.exists || (copyInfo as any).size === 0) {
          throw new Error('Copied file is missing or empty');
        }

        finalArtwork = destUri;
        console.log('[EditPlaylistModal] Artwork saved to:', destUri);

        // Delete the OLD custom artwork file if it lives in our managed dir
        if (
          playlist.artwork &&
          playlist.artwork.startsWith(playlistDirUri) &&
          playlist.artwork !== destUri
        ) {
          FileSystemLegacy.deleteAsync(playlist.artwork, { idempotent: true })
            .catch(() => { });
        }
      } catch (err) {
        console.error('[EditPlaylistModal] Failed to persist artwork', err);
        // Keep the temp URI as fallback so the user still sees something,
        // but log a warning — it won't survive app restart.
        finalArtwork = artwork;
      }
    }

    renamePlaylist(playlistId, trimmed);
    setPlaylistArtwork(playlistId, finalArtwork);
    updatePlaylistSongs(playlistId, selectedSongIds);
    onClose();
  };

  const filteredSongs = songs.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.artist.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
        >
          {/* ── Header ── */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Playlist</Text>
            <TouchableOpacity
              onPress={handleSave}
              disabled={!name.trim()}
              style={[styles.saveBtn, !name.trim() && styles.saveBtnDisabled]}
            >
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>

          {/* ── Cover + Name ── */}
          <View style={styles.topSection}>
            <View style={styles.coverSelector}>
              <TouchableOpacity
                style={styles.coverBtn}
                activeOpacity={0.8}
                onPress={handlePickImage}
              >
                {/* Only show image once we've verified the URI */}
                {artworkVerified && artwork ? (
                  <Image source={{ uri: artwork }} style={styles.coverImg} />
                ) : (
                  <PlaylistCover
                    songIds={selectedSongIds}
                    songs={songs}
                    playlistName={name || 'Playlist'}
                    customArtwork={undefined}
                    size={110}
                  />
                )}
                <View style={styles.cameraOverlay}>
                  <Camera size={20} color="#FFFFFF" />
                  <Text style={styles.cameraText}>Change</Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Playlist name"
                placeholderTextColor={Colors.textTertiary}
                maxLength={60}
              />
            </View>
          </View>

          {/* ── Song search ── */}
          <View style={styles.searchBar}>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search songs to add..."
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* ── Songs list ── */}
          <FlatList
            data={filteredSongs}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.songList}
            renderItem={({ item }) => {
              const isSelected = selectedSongIds.includes(item.id);
              return (
                <TouchableOpacity
                  style={[styles.songItem, isSelected && styles.songItemActive]}
                  onPress={() => handleToggleSong(item.id)}
                  activeOpacity={0.7}
                >
                  {item.artwork ? (
                    <Image source={{ uri: item.artwork }} style={styles.songArt} />
                  ) : (
                    <View style={styles.songArtFallback}>
                      <Music size={16} color={Colors.textTertiary} />
                    </View>
                  )}
                  <View style={styles.songInfo}>
                    <Text style={styles.songTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.songArtist} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.checkboxChecked,
                    ]}
                  >
                    {isSelected && <Check size={12} color={Colors.background} />}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  saveBtn: {
    backgroundColor: Colors.accentDim,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.accent,
  },
  topSection: {
    flexDirection: 'row',
    padding: Spacing.md,
    gap: Spacing.md,
    alignItems: 'center',
  },
  coverSelector: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  coverBtn: {
    width: 110,
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverImg: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.md,
  },
  cameraOverlay: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.5)',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  inputContainer: {
    flex: 1,
    gap: Spacing.xs,
  },
  inputLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    height: 44,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    color: Colors.textPrimary,
    fontSize: FontSize.base,
  },
  searchBar: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  searchInput: {
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
  },
  songList: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
  },
  songItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.02)',
    gap: Spacing.md,
  },
  songItemActive: {
    backgroundColor: 'rgba(255,255,255,0.01)',
  },
  songArt: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
  },
  songArtFallback: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  songInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  songTitle: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  songArtist: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: BorderRadius.xs,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accent,
  },
});