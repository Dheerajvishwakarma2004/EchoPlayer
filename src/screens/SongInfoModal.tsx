import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useLibraryStore } from '../store/libraryStore';
import { useToastStore } from '../store/toastStore';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { ChevronDown, Heart, FileText, Calendar, HardDrive, Play, Music, Copy } from 'lucide-react-native';
import { formatDuration } from '../utils/formatTime';
import * as Clipboard from 'expo-clipboard';

export function SongInfoModal() {
  const route = useRoute<any>();
  const nav = useNavigation();
  const { songId } = route.params;
  const { songs, isFavorite, toggleFavorite, mostPlayed } = useLibraryStore();
  const toast = useToastStore();

  const song = songs.find((s) => s.id === songId);

  if (!song) {
    return (
      <SafeAreaView style={styles.root}>
        <Text style={styles.errorText}>Song not found</Text>
      </SafeAreaView>
    );
  }

  const isFav = isFavorite(song.id);
  const playCount = mostPlayed.get(song.id) ?? 0;
  const fileExtension = song.filename.split('.').pop()?.toUpperCase() ?? 'MP3';

  const dateAddedStr = React.useMemo(() => {
    try {
      const date = new Date(song.dateAdded);
      const formatted = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return `Added ${formatted}`;
    } catch {
      return 'Unknown';
    }
  }, [song.dateAdded]);

  const handleCopyPath = async () => {
    await Clipboard.setStringAsync(song.uri);
    toast.show('Copied file path to clipboard');
  };

  const handleToggleFavorite = () => {
    toggleFavorite(song.id);
    toast.show(isFav ? 'Removed from favorites' : 'Added to favorites');
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.closeBtn}>
          <ChevronDown size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Details</Text>
        <TouchableOpacity onPress={handleToggleFavorite} style={styles.favBtn}>
          <Heart size={22} color={isFav ? Colors.error : Colors.textPrimary} fill={isFav ? Colors.error : 'transparent'} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Large Artwork */}
        <View style={styles.artContainer}>
          {song.artwork ? (
            <Image source={{ uri: song.artwork }} style={styles.artwork} />
          ) : (
            <View style={styles.artworkFallback}>
              <Music size={64} color={Colors.textTertiary} />
            </View>
          )}
        </View>

        {/* Title / Artist */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{song.title}</Text>
          <Text style={styles.artist}>{song.artist}</Text>
        </View>

        <View style={styles.divider} />

        {/* Technical / Metadata info rows */}
        <View style={styles.detailsGroup}>
          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Music size={16} color={Colors.textTertiary} />
              <Text style={styles.detailLabel}>Album</Text>
            </View>
            <Text style={styles.detailValue}>{song.album || 'Unknown Album'}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <FileText size={16} color={Colors.textTertiary} />
              <Text style={styles.detailLabel}>Format</Text>
            </View>
            <Text style={styles.detailValue}>{fileExtension}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Calendar size={16} color={Colors.textTertiary} />
              <Text style={styles.detailLabel}>Added</Text>
            </View>
            <Text style={styles.detailValue}>{dateAddedStr}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Play size={16} color={Colors.textTertiary} />
              <Text style={styles.detailLabel}>Plays</Text>
            </View>
            <Text style={styles.detailValue}>{playCount} {playCount === 1 ? 'play' : 'plays'}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <HardDrive size={16} color={Colors.textTertiary} />
              <Text style={styles.detailLabel}>Duration</Text>
            </View>
            <Text style={styles.detailValue}>{formatDuration(song.duration)}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Filename & Path */}
        <View style={styles.fileDetails}>
          <Text style={styles.fileHeader}>FILE DETAILS</Text>

          <View style={styles.fileCard}>
            <Text style={styles.fileNameLabel}>Filename</Text>
            <Text style={styles.fileNameValue}>{song.filename}</Text>

            <View style={styles.pathHeaderRow}>
              <Text style={styles.fileNameLabel}>File Path</Text>
              <TouchableOpacity onPress={handleCopyPath} style={styles.copyBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Copy size={14} color={Colors.accent} />
                <Text style={styles.copyText}>Copy</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.filePathValue} numberOfLines={3}>
              {song.uri}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  errorText: {
    fontSize: FontSize.md,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  closeBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  favBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingBottom: 60,
  },
  artContainer: {
    alignItems: 'center',
    marginVertical: Spacing.xl,
  },
  artwork: {
    width: 220,
    height: 220,
    borderRadius: BorderRadius.xl,
  },
  artworkFallback: {
    width: 220,
    height: 220,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  titleContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.xs,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  artist: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginVertical: Spacing.xl,
    marginHorizontal: Spacing.lg,
  },
  detailsGroup: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  detailLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  fileDetails: {
    paddingHorizontal: Spacing.lg,
  },
  fileHeader: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  fileCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  fileNameLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  fileNameValue: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  pathHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentDim,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  copyText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.accent,
  },
  filePathValue: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
});
