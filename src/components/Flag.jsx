const flags = {
  FR: (
    <>
      <rect width="1" height="2" fill="#002654" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce1126" />
    </>
  ),
  IT: (
    <>
      <rect width="1" height="2" fill="#009246" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce2b37" />
    </>
  ),
  DE: (
    <>
      <rect width="3" height="0.667" fill="#000" />
      <rect y="0.667" width="3" height="0.667" fill="#dd0000" />
      <rect y="1.333" width="3" height="0.667" fill="#ffce00" />
    </>
  ),
  ES: (
    <>
      <rect width="3" height="2" fill="#aa151b" />
      <rect y="0.5" width="3" height="1" fill="#f1bf00" />
    </>
  ),
  RU: (
    <>
      <rect width="3" height="0.667" fill="#fff" />
      <rect y="0.667" width="3" height="0.667" fill="#0039a6" />
      <rect y="1.333" width="3" height="0.667" fill="#d52b1e" />
    </>
  ),
  NL: (
    <>
      <rect width="3" height="0.667" fill="#ae1c28" />
      <rect y="0.667" width="3" height="0.667" fill="#fff" />
      <rect y="1.333" width="3" height="0.667" fill="#21468b" />
    </>
  ),
  PL: (
    <>
      <rect width="3" height="1" fill="#fff" />
      <rect y="1" width="3" height="1" fill="#dc143c" />
    </>
  ),
  UA: (
    <>
      <rect width="3" height="1" fill="#0057b7" />
      <rect y="1" width="3" height="1" fill="#ffd700" />
    </>
  ),
  RO: (
    <>
      <rect width="1" height="2" fill="#002b7f" />
      <rect x="1" width="1" height="2" fill="#fcd116" />
      <rect x="2" width="1" height="2" fill="#ce1126" />
    </>
  ),
  GB: (
    <>
      <clipPath id="gb-clip">
        <path d="M0,0 v2 h3 v-2 z" />
      </clipPath>
      <g clipPath="url(#gb-clip)">
        <rect width="3" height="2" fill="#012169" />
        <path d="M0,0 L3,2 M3,0 L0,2" stroke="#fff" strokeWidth="0.4" />
        <path d="M0,0 L3,2 M3,0 L0,2" stroke="#c8102e" strokeWidth="0.15" />
        <path d="M1.5,0 v2 M0,1 h3" stroke="#fff" strokeWidth="0.6" />
        <path d="M1.5,0 v2 M0,1 h3" stroke="#c8102e" strokeWidth="0.35" />
      </g>
    </>
  ),
}

export default function Flag({ code, className }) {
  return (
    <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
      {flags[code]}
    </svg>
  )
}
