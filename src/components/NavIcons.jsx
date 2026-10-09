// Icônes absentes de lucide, dessinées dans le même style (24×24, trait 2px, couleur héritée).
const Svg = ({ size = 24, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

// Deckbox : boîte avec couvercle et cartes qui dépassent
export const Deckbox = ({ size }) => (
  <Svg size={size}>
    <path d="M8 6V3h8v3" />
    <rect x="4" y="6" width="16" height="15" rx="2" />
    <path d="M4 11h16" />
    <path d="M10 15h4" />
  </Svg>
)

// Booster : paquet aux bords sertis en haut et en bas
export const Booster = ({ size }) => (
  <Svg size={size}>
    <path d="M6 3l1.5 1.5L9 3l1.5 1.5L12 3l1.5 1.5L15 3l1.5 1.5L18 3v18l-1.5-1.5L15 21l-1.5-1.5L12 21l-1.5-1.5L9 21l-1.5-1.5L6 21z" />
    <path d="M9 9l3-2 3 2v4l-3 3-3-3z" />
  </Svg>
)
