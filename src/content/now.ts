export interface Book {
  title: string
  author: string
  isbn?: string
}

export interface Album {
  title: string
  artist: string
  releaseId?: string
}

// Open Library hosts covers by ISBN. `default=false` makes a missing cover
// a 404 (so the card shows its empty frame) instead of a blank 1×1 image.
export const bookCoverUrl = (isbn: string) =>
  `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`

// Cover Art Archive hosts covers by MusicBrainz release ID, and returns a
// 404 for a release without front art (so the card shows its empty frame).
export const albumCoverUrl = (releaseId: string) =>
  `https://coverartarchive.org/release/${releaseId}/front-500`

export const nowReading: Book = {
  title: 'The Thrice-Bound Fool',
  author: 'Christopher Buehlman',
  isbn: '9781250621214',
}

// Impulse! AS-54, the 1964 US stereo pressing
export const nowSpinning: Album = {
  title: 'Mingus Mingus Mingus Mingus Mingus',
  artist: 'Charles Mingus',
  releaseId: '70d13ec1-e731-3775-b70f-c1a2fb416828',
}
