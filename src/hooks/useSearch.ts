import { useState, useMemo } from 'react';
import { Song } from '../types';

export function useSearch(songs: Song[]) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!query.trim()) return songs;
    const q = query.toLowerCase().trim();
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q)  ||
        s.artist.toLowerCase().includes(q) ||
        s.album.toLowerCase().includes(q),
    );
  }, [songs, query]);

  return {
    query,
    setQuery,
    results,
    isSearching: query.trim().length > 0,
    clear:       () => setQuery(''),
  };
}