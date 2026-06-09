export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  uri: string;
  artwork?: string;
  lyrics?: string;
  filename: string;
  dateAdded: number;
}

export interface Playlist {
  id: string;
  name: string;
  songIds: string[];
  createdAt: number;
  updatedAt: number;
  artwork?: string;
}

export type ShuffleMode = 'off' | 'on';
export type RepeatMode = 'off' | 'track' | 'queue';

/**
 * Describes where the current queue originated from.
 * Displayed as a subtitle on the Queue screen.
 */
export interface QueueSource {
  type: 'library' | 'playlist' | 'favorites' | 'recent' | 'mostPlayed' | 'search';
  label: string;
}