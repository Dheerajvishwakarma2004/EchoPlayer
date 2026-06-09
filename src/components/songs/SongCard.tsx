import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Song } from '../../types';
import { Colors, FontSize, BorderRadius } from '../../utils/colors';
import { Music } from 'lucide-react-native';

interface Props { song: Song; onPress: () => void; isActive?: boolean; }

export const SongCard = memo(function SongCard({ song, onPress, isActive = false }: Props) {
  return (
    <TouchableOpacity style={styles.root} onPress={onPress} activeOpacity={0.75}>
      {song.artwork
        ? <Image source={{ uri: song.artwork }} style={styles.art} />
        : <View style={[styles.art, styles.artFallback]}>
            <Music size={28} color={Colors.textTertiary} />
          </View>
      }
      <Text style={[styles.title, isActive && styles.titleActive]} numberOfLines={2}>
        {song.title}
      </Text>
      <Text style={styles.artist} numberOfLines={1}>{song.artist}</Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  root:        { width: 130 },
  art:         { width: 122, height: 122, borderRadius: BorderRadius.md, marginBottom: 8 },
  artFallback: { backgroundColor: Colors.surfaceElevated, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  title:       { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textPrimary, lineHeight: 18, marginBottom: 3 },
  titleActive: { color: Colors.accentLight },
  artist:      { fontSize: FontSize.xs, color: Colors.textSecondary },
});