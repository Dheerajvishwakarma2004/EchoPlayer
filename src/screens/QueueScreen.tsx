import React, { useCallback, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    Animated,
    PanResponder,
    Dimensions,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { AudioService } from '../services/AudioService';
import { Song } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { formatDuration } from '../utils/formatTime';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { showCustomAlert } from '../store/alertStore';
import {
    ChevronDown,
    Music,
    GripVertical,
    MoreVertical,
    ListMusic,
    Trash2,
} from 'lucide-react-native';
import { SongItem } from '../components/songs/SongItem';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── QueueScreen ──────────────────────────────────────────────────────────────

export function QueueScreen() {
    const nav = useNavigation<any>();

    const {
        queue,
        queueIndex,
        queueSource,
        isPlaying,
        currentSong,
        removeFromQueue,
        reorderQueue,
        setQueueIndex,
        setLoading,
    } = usePlayerStore();

    const { addToRecent, incrementPlayCount } = useLibraryStore();

    const listRef = useRef<FlatList>(null);

    const [optionsSong, setOptionsSong] = useState<Song | null>(null);
    const [optionsIndex, setOptionsIndex] = useState<number | null>(null);
    const [optionsVisible, setOptionsVisible] = useState(false);
    const [addSongModalVisible, setAddSongModalVisible] = useState(false);
    const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handlePlay = useCallback(
        async (index: number) => {
            if (index === queueIndex) return; // already playing

            const song = queue[index];
            if (!song) return;

            setQueueIndex(index);
            setLoading(true);

            try {
                await AudioService.loadAndPlay(song);
            } catch {
                setLoading(false);
                return;
            }

            addToRecent(song);
            incrementPlayCount(song.id);
        },
        [queue, queueIndex, setQueueIndex, setLoading, addToRecent, incrementPlayCount],
    );

    const handleShowOptions = useCallback((song: Song, index: number) => {
        setOptionsSong(song);
        setOptionsIndex(index);
        setOptionsVisible(true);
    }, []);

    const handleOpenAddPlaylist = useCallback((song: Song) => {
        setSelectedSongId(song.id);
        setAddSongModalVisible(true);
    }, []);

    const handleRemoveFromQueue = useCallback(() => {
        if (optionsIndex !== null) {
            removeFromQueue(optionsIndex);
        }
    }, [optionsIndex, removeFromQueue]);

    const handleClearQueue = useCallback(() => {
        showCustomAlert(
            'Clear Queue',
            'Remove all songs from the Up Next queue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => {
                        usePlayerStore.setState({
                            queue: [],
                            queueIndex: 0,
                            currentSong: null,
                            isMiniPlayerVisible: false,
                        });
                        nav.goBack();
                    },
                },
            ],
        );
    }, [nav]);

    // ── Empty state ───────────────────────────────────────────────────────────

    if (queue.length === 0) {
        return (
            <SafeAreaView style={styles.root}>
                <View style={styles.topBar}>
                    <TouchableOpacity
                        onPress={() => nav.goBack()}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={styles.closeBtn}
                    >
                        <ChevronDown size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.topBarTitle}>Up Next</Text>
                    <View style={styles.topBarSpacer} />
                </View>

                <View style={styles.emptyWrap}>
                    <View style={styles.emptyIconCircle}>
                        <ListMusic size={36} color={Colors.accent} />
                    </View>
                    <Text style={styles.emptyTitle}>Queue is empty</Text>
                    <Text style={styles.emptySubtitle}>
                        Play a song from your library to start building your queue.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────

    const upcomingQueue = queue.slice(queueIndex);
    const upNext = upcomingQueue.slice(1);

    return (
        <View style={styles.root}>
            <SafeAreaView style={styles.safeRoot}>

                {/* ── Top bar ── */}
                <View style={styles.topBar}>
                    <TouchableOpacity
                        onPress={() => nav.goBack()}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={styles.closeBtn}
                    >
                        <ChevronDown size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>

                    <View style={styles.topBarCenter}>
                        <Text style={styles.topBarTitle}>Up Next</Text>
                        <Text style={styles.topBarSource} numberOfLines={1}>
                            From {queueSource.label}
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={handleClearQueue}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={styles.clearBtn}
                    >
                        <Trash2 size={18} color={Colors.error} />
                    </TouchableOpacity>
                </View>



                {/* ── Queue list ── */}
                <FlatList
                    ref={listRef}
                    data={upcomingQueue}
                    keyExtractor={(item, i) => `${item.id}-${i}`}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item, index }) => {
                        const actualIndex = queueIndex + index;
                        const isActive = index === 0;

                        return (
                            <>
                                {/* Section divider before current song */}
                                {index === 0 && (
                                    <View style={styles.sectionLabel}>
                                        <View style={styles.nowPlayingDividerLine} />
                                        <Text style={styles.sectionLabelText}>NOW PLAYING</Text>
                                        <View style={styles.nowPlayingDividerLine} />
                                    </View>
                                )}
                                {/* Section divider before up next */}
                                {index === 1 && upNext.length > 0 && (
                                    <View style={styles.sectionLabel}>
                                        <Text style={styles.sectionLabelText}>UP NEXT</Text>
                                    </View>
                                )}

                                <SongItem
                                    song={item}
                                    isActive={isActive}
                                    onPress={() => handlePlay(actualIndex)}
                                    onShowOptions={(song) => handleShowOptions(song, actualIndex)}
                                />
                            </>
                        );
                    }}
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
                    onRemoveFromQueue={handleRemoveFromQueue}
                />
            </SafeAreaView>
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    safeRoot: {
        flex: 1,
    },

    // ── Top bar ──
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.04)',
    },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    topBarCenter: {
        alignItems: 'center',
        flex: 1,
        paddingHorizontal: Spacing.sm,
    },
    topBarTitle: {
        fontSize: FontSize.md,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    topBarSource: {
        fontSize: FontSize.xs,
        color: Colors.textTertiary,
        marginTop: 2,
    },
    topBarSpacer: {
        width: 40,
    },
    clearBtn: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(239,68,68,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.15)',
    },

    // ── Summary ──

    // ── Section labels ──
    sectionLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        gap: Spacing.sm,
    },
    sectionLabelText: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.textTertiary,
        letterSpacing: 1.2,
    },
    nowPlayingDividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: Colors.accent,
        opacity: 0.25,
    },

    // ── List ──
    listContent: {
        paddingBottom: 120,
    },

    // ── Empty state ──
    emptyWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: Spacing.xl,
        gap: Spacing.md,
    },
    emptyIconCircle: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(255,255,255,0.03)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: Spacing.sm,
    },
    emptyTitle: {
        fontSize: FontSize.lg,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    emptySubtitle: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
});