export interface Book {
  title: string
  author: string
  isbn?: string
}

export interface Album {
  title: string
  artist: string
  coverUrl?: string
}

// Open Library hosts covers by ISBN. `default=false` makes a missing cover
// a 404 (so the card shows its empty frame) instead of a blank 1×1 image.
export const bookCoverUrl = (isbn: string) =>
  `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`

export const nowReading: Book = {
  title: 'The Thrice-Bound Fool',
  author: 'Christopher Buehlman',
  isbn: '9781250621214',
}

// Covers under /covers-local/ are local-only files (git-ignored, never
// committed). Where they're missing, as on GitHub and in CI, the card
// shows an empty frame instead.
export const nowSpinning: Album = {
  title: 'Get Behind Me Satan',
  artist: 'The White Stripes',
  coverUrl: '/covers-local/get-behind-me-satan.jpg',
}
