import {
  Newspaper, Layers, FolderInput, BookCopy, Boxes, Heart, PencilRuler,
  BookOpen, Trophy, Sparkles, Gavel, Fish,
} from 'lucide-react'
import { Deckbox, Booster } from '../components/NavIcons'

export const navItems = [
  { key: 'articles', icon: Newspaper, to: '/articles' },
  { key: 'spoilers', icon: Sparkles, to: '/spoilers' },
  { key: 'bans', icon: Gavel, to: '/bans' },
  { key: 'cards', icon: Layers, to: '/cards' },
  { key: 'collection', icon: FolderInput, to: '/collection' },
  { key: 'wishlist', icon: Heart, to: '/wishlist' },
  { key: 'decks', icon: BookCopy, to: '/decks' },
  { key: 'deckbuilding', icon: PencilRuler, to: '/deckbuilding' },
  { key: 'goldfishing', icon: Fish, to: '/goldfishing' },
  { key: 'meta', icon: Boxes, to: '/metagame' },
  { key: 'edh', icon: Deckbox, to: '/edh' },
  { key: 'limited', icon: Booster, to: '/draft-sealed' },
  { key: 'rules', icon: BookOpen, to: '/rules' },
  { key: 'tournaments', icon: Trophy, to: '/tournaments' },
]
