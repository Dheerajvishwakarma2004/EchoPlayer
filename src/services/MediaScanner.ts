import * as MediaLibrary from 'expo-media-library';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { copyAsync } from 'expo-file-system/legacy';
import MusicInfo from 'expo-music-info-2';
import { Song } from '../types';
import {
  AUDIO_EXTENSIONS,
  MIN_DURATION_SEC,
  ARTWORK_DIR,
} from '../utils/constants';

/**
 * Permanent artwork directory inside documentDirectory.
 * documentDirectory is never purged by the OS, unlike cacheDirectory.
 * We normalise the trailing slash here once so every path built from
 * this constant is consistent across Android and iOS.
 */
const getArtworkDirUri = (): string => {
  const base = FileSystemLegacy.documentDirectory ?? '';
  // Ensure exactly one trailing slash
  const normalised = base.endsWith('/') ? base : base + '/';
  return normalised + ARTWORK_DIR;
};

export class MediaScanner {
  static async requestPermission(): Promise<boolean> {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    return status === 'granted';
  }

  /**
   * Ensure the permanent artwork directory exists.
   * Safe to call multiple times — uses intermediates:true.
   */
  static async ensureArtworkDir(): Promise<void> {
    const artworkDirUri = getArtworkDirUri();
    try {
      const info = await FileSystemLegacy.getInfoAsync(artworkDirUri);
      if (!info.exists) {
        await FileSystemLegacy.makeDirectoryAsync(artworkDirUri, {
          intermediates: true,
        });
        console.log('[MediaScanner] Created artwork directory:', artworkDirUri);
      }
    } catch (e) {
      console.warn('[MediaScanner] Failed to ensure artwork directory', e);
    }
  }

  /**
   * Save a base64 data-URI to a PERMANENT file and return the file URI.
   *
   * - Uses documentDirectory so the file survives OS cache purges.
   * - If a valid cached file already exists we return it immediately
   *   (makes re-scans fast).
   * - If a stale/zero-byte file exists we overwrite it.
   */
  private static async saveArtworkToFile(
    songId: string,
    dataUri: string,
  ): Promise<string | undefined> {
    const artworkDirUri = getArtworkDirUri();
    try {
      const safeId = songId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const artFileUri = `${artworkDirUri}${safeId}.jpg`;

      // Check for a valid existing file — skip writing if found
      const info = await FileSystemLegacy.getInfoAsync(artFileUri);
      if (info.exists && (info as any).size > 0) {
        return artFileUri;
      }

      // Strip data-URI prefix to get raw base64
      const base64Data = dataUri.replace(/^data:[^;]+;base64,/, '');
      if (!base64Data) {
        console.warn('[MediaScanner:ART] Empty base64 for', safeId);
        return undefined;
      }

      await FileSystemLegacy.writeAsStringAsync(artFileUri, base64Data, {
        encoding: FileSystemLegacy.EncodingType.Base64,
      });

      // Verify the written file has non-zero size
      const verify = await FileSystemLegacy.getInfoAsync(artFileUri);
      if (!verify.exists || (verify as any).size === 0) {
        console.warn('[MediaScanner:ART] Written file verification failed for', safeId);
        return undefined;
      }

      return artFileUri;
    } catch (e) {
      console.warn('[MediaScanner:ART] Failed to save artwork', e);
      return undefined;
    }
  }

  static async scanSongs(): Promise<Song[]> {
    // Ensure artwork directory exists before scan starts
    await MediaScanner.ensureArtworkDir();

    // Temp directory for content:// → file:// copies during metadata extraction
    const tempDirUri = FileSystemLegacy.cacheDirectory + 'temp_meta/';
    try {
      const tempDirInfo = await FileSystemLegacy.getInfoAsync(tempDirUri);
      if (tempDirInfo.exists) {
        await FileSystemLegacy.deleteAsync(tempDirUri, { idempotent: true });
      }
      await FileSystemLegacy.makeDirectoryAsync(tempDirUri, {
        intermediates: true,
      });
    } catch (e) {
      console.warn('[MediaScanner] Failed to recreate temp directory', e);
    }

    const songs: Song[] = [];
    let hasNextPage = true;
    let endCursor: string | undefined;

    while (hasNextPage) {
      const result = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.audio,
        first: 300,
        after: endCursor,
        sortBy: MediaLibrary.SortBy.default,
      });

      for (const asset of result.assets) {
        if (asset.duration < MIN_DURATION_SEC) continue;

        const ext = asset.filename
          .toLowerCase()
          .substring(asset.filename.lastIndexOf('.'));

        if (!AUDIO_EXTENSIONS.includes(ext)) continue;

        let finalTitle = '';
        let finalArtist = '';
        let finalAlbum = 'Unknown Album';
        let artworkUri: string | undefined;
        let lyricsText: string | undefined;

        let tempFileUri: string | undefined;
        let scanUri = asset.uri;

        // Android content:// URIs must be copied to file:// for metadata libs
        if (scanUri.startsWith('content://')) {
          try {
            tempFileUri = `${tempDirUri}temp_${asset.id}${ext}`;
            await copyAsync({ from: scanUri, to: tempFileUri });
            scanUri = tempFileUri;
          } catch (copyErr) {
            console.warn(
              '[MediaScanner] Failed to copy content:// for',
              asset.filename,
              copyErr,
            );
          }
        }

        try {
          const metadata = await MusicInfo.getMusicInfoAsync(scanUri, {
            title: true,
            artist: true,
            album: true,
            picture: true,
            lyrics: true,
          });

          if (metadata) {
            if (metadata.title?.trim()) finalTitle = metadata.title.trim();
            if (metadata.artist?.trim()) finalArtist = metadata.artist.trim();
            if (metadata.album?.trim()) finalAlbum = metadata.album.trim();
            if (metadata.lyrics?.trim()) lyricsText = metadata.lyrics;

            if (metadata.picture?.pictureData) {
              // Safety limit: 5MB base64 string max to prevent JS thread OOM or disk bloat
              if (metadata.picture.pictureData.length > 5 * 1024 * 1024) {
                console.warn('[MediaScanner] Artwork too large, skipping to prevent OOM');
              } else {
                // Save to documentDirectory — permanent, survives OS cache purges
                artworkUri = await MediaScanner.saveArtworkToFile(
                  asset.id,
                  metadata.picture.pictureData,
                );
              }
            }
          }
        } catch (e) {
          console.warn(
            '[MediaScanner] Failed to get music info for',
            asset.filename,
            e,
          );
        } finally {
          // Always clean up temp file
          if (tempFileUri) {
            FileSystemLegacy.deleteAsync(tempFileUri, { idempotent: true }).catch(
              () => { },
            );
          }
        }

        // Filename fallback for missing ID3 tags
        if (!finalTitle || !finalArtist || finalArtist === 'Unknown Artist') {
          const parsed = MediaScanner.parseMetadataFromFilename(asset.filename);
          if (parsed) {
            if (!finalTitle) finalTitle = parsed.title;
            if (!finalArtist || finalArtist === 'Unknown Artist') finalArtist = parsed.artist;
          }
        }

        if (!finalTitle) finalTitle = MediaScanner.cleanTitle(asset.filename);
        if (!finalArtist) finalArtist = 'Unknown Artist';

        const corrected = MediaScanner.checkAndSwapIfSwapped(
          finalTitle,
          finalArtist,
        );
        finalTitle = corrected.title;
        finalArtist = corrected.artist;

        songs.push({
          id: asset.id,
          title: finalTitle,
          artist: finalArtist,
          album: finalAlbum,
          artwork: artworkUri,
          lyrics: lyricsText,
          duration: asset.duration,
          uri: asset.uri,
          filename: asset.filename,
          dateAdded: asset.creationTime,
        });
      }

      hasNextPage = result.hasNextPage;
      endCursor = result.endCursor;
    }

    console.log(
      `[MediaScanner] Scan complete: ${songs.length} total, ` +
      `${songs.filter(s => s.artwork).length} with artwork`,
    );

    return songs.sort((a, b) =>
      a.title.toLowerCase().localeCompare(b.title.toLowerCase()),
    );
  }

  // ─── Metadata helpers ────────────────────────────────────────────────────

  public static parseMetadataFromFilename(
    filename: string,
  ): { title: string; artist: string } | null {
    let clean = filename.replace(/\.[^/.]+$/, '').trim();

    const patterns = [
      /\b(official\s+video|official\s+audio|official\s+lyric\s+video|official\s+music\s+video)\b/gi,
      /\b(lyric\s+video|lyrics\s+video|lyrics|lyric)\b/gi,
      /\b(hd|hq|hq\s+audio|320kbps|256kbps|128kbps|4k|1080p)\b/gi,
      /\b(official|original|remix|cover|extended\s+mix|radio\s+edit|prod\b.*?)\b/gi,
      /\b(mp3|m4a|wav|flac)\b/gi,
      /[\[(](.*?)[\])]/g,
    ];

    for (const pattern of patterns) {
      clean = clean.replace(pattern, ' ');
    }

    clean = clean.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

    const separators = [' - ', ' – ', ' — ', ' | ', ' : ', ' _-_ '];
    for (const sep of separators) {
      if (clean.includes(sep)) {
        const parts = clean.split(sep);
        const filteredParts = parts.filter((p) => {
          const pl = p.toLowerCase();
          return !(
            pl.includes('.com') || pl.includes('.app') ||
            pl.includes('.net') || pl.includes('.org') ||
            pl.includes('.is') || pl.includes('.cc') ||
            pl.includes('spotidown') || pl.includes('y2mate') ||
            pl.includes('ytmp3') || pl.includes('downloader') ||
            pl.includes('mp3juices')
          );
        });

        if (filteredParts.length >= 2) {
          const p0 = MediaScanner.capitalizeWords(filteredParts[0].trim());
          const p1 = MediaScanner.capitalizeWords(filteredParts[1].trim());
          return MediaScanner.checkAndSwapIfSwapped(p0, p1);
        }
        if (filteredParts.length === 1) {
          return {
            title: MediaScanner.capitalizeWords(filteredParts[0].trim()),
            artist: 'Unknown Artist',
          };
        }
      }
    }

    return {
      title: MediaScanner.capitalizeWords(clean),
      artist: 'Unknown Artist',
    };
  }

  private static checkAndSwapIfSwapped(
    title: string,
    artist: string,
  ): { title: string; artist: string } {
    const popularArtists = [
      'sheeran', 'eminem', 'swift', 'bieber', 'gomez', 'perry', 'grande', 'mars',
      'styles', 'drake', 'weeknd', 'lipa', 'eilish', 'coldplay', 'imagine', 'arijit',
      'diljit', 'badshah', 'shreya', 'neha', 'lata', 'kishore', 'rafi', 'sonu',
      'walker', 'guetta', 'harris', 'avicii', 'tiesto', 'kygo', 'zedd', 'marshmello',
    ];

    const titleLower = title.toLowerCase();
    const artistLower = artist.toLowerCase();

    const titleHasArtist = popularArtists.some(a => titleLower.includes(a));
    const artistHasArtist = popularArtists.some(a => artistLower.includes(a));

    if (titleHasArtist && !artistHasArtist) {
      return { title: artist, artist: title };
    }
    return { title, artist };
  }

  private static capitalizeWords(str: string): string {
    return str
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ')
      .trim();
  }

  private static cleanTitle(filename: string): string {
    return filename
      .replace(/\.[^/.]+$/, '')
      .replace(/^\d+[\s.\-_]+/, '')
      .replace(/_/g, ' ')
      .trim();
  }
}