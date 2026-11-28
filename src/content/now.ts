export interface Book {
  title: string
  author: string
  coverUrl?: string
}

export interface Album {
  title: string
  artist: string
  coverUrl?: string
}

// Covers under /covers-local/ are local-only files (git-ignored, never
// committed). Where they're missing, as on GitHub and in CI, the card
// shows an empty frame instead.
export const nowReading: Book = {
  title: "Giovanni's Room",
  author: 'James Baldwin',
  coverUrl: '/covers-local/giovannis-room.webp',
}

export const nowSpinning: Album = {
  title: 'Get Behind Me Satan',
  artist: 'The White Stripes',
  coverUrl: '/covers-local/get-behind-me-satan.jpg',
}
