import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { Playlist } from '../../types';
import { usePlaylistStore } from '../../store/playlistStore';
import { useLibraryStore } from '../../store/libraryStore';
import { useToastStore } from '../../store/toastStore';
import { showCustomAlert } from '../../store/alertStore';
import { Edit2, Play, Shuffle, Trash2 } from 'lucide-react-native';
import { PlaylistCover } from '../../screens/PlaylistScreen';

interface Props {
  visible: boolean;
  playlist: Playlist | null;
  onClose: () => void;
  onEdit: (playlist: Playlist) => void;
  onPlay: (playlist: Playlist) => void;
  onShuffle: (playlist: Playlist) => void;
}

export function PlaylistOptionsSheet({
  visible,
  playlist,
  onClose,
  onEdit,
  onPlay,
  onShuffle,
}: Props) {
  const { deletePlaylist } = usePlaylistStore();
  const { songs } = useLibraryStore();
  const toast = useToastStore();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  if (!playlist) return null;

  const handleClose = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(onClose);
  };

  const handleEditOption = () => {
    handleClose();
    setTimeout(() => {
      onEdit(playlist);
    }, 250);
  };

  const handlePlayOption = () => {
    handleClose();
    onPlay(playlist);
  };

  const handleShuffleOption = () => {
    handleClose();
    onShuffle(playlist);
  };

  const handleDelete = () => {
    showCustomAlert(
      'Delete Playlist',
      `Are you sure you want to delete "${playlist.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            handleClose();
            deletePlaylist(playlist.id);
            toast.show('Deleted playlist');
          },
        },
      ]
    );
  };

  const backdropOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.7],
  });

  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [500, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
          <View style={styles.dragPill} />

          <View style={styles.header}>
            <PlaylistCover
              songIds={playlist.songIds}
              songs={songs}
              playlistName={playlist.name}
              customArtwork={playlist.artwork}
              size={52}
            />
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>
                {playlist.name}
              </Text>
              <Text style={styles.tracks} numberOfLines={1}>
                {playlist.songIds.length} {playlist.songIds.length === 1 ? 'track' : 'tracks'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.options}>
            <TouchableOpacity style={styles.row} onPress={handlePlayOption} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(45,232,208,0.08)' }]}>
                <Play size={20} color={Colors.accent} fill={Colors.accent} />
              </View>
              <Text style={styles.rowText}>Play All</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handleShuffleOption} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(45,232,208,0.08)' }]}>
                <Shuffle size={20} color={Colors.accent} />
              </View>
              <Text style={styles.rowText}>Shuffle Play</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handleEditOption} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(59,130,246,0.08)' }]}>
                <Edit2 size={20} color="#3b82f6" />
              </View>
              <Text style={styles.rowText}>Edit Playlist</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handleDelete} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                <Trash2 size={20} color={Colors.error} />
              </View>
              <Text style={styles.rowText}>Delete Playlist</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpacer} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    borderBottomWidth: 0,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  tracks: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: Spacing.sm,
  },
  options: {
    gap: 2,
  },
  row: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  bottomSpacer: {
    height: 40,
  },
});
