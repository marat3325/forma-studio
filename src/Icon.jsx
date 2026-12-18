const glyphs = {
  undo: <path d="M9 4 3 10l6 6M4 10h11a6 6 0 0 1 0 12h-3" />,
  next: <path d="M4 12h16m-7-7 7 7-7 7" />,
  prev: <path d="M20 12H4m7-7-7 7 7 7" />,
  launch: <path d="M5 19 19 5M5 5h14v14" />,
  down: <path d="M12 3v17m-7-7 7 7 7-7" />,
  up: <path d="M12 21V4m-7 7 7-7 7 7" />,
  play: (
    <path
      d="M6 4.7a1.6 1.6 0 0 1 2.44-1.36l12 7.3a1.6 1.6 0 0 1 0 2.72l-12 7.3A1.6 1.6 0 0 1 6 19.3Z"
      stroke="none"
      fill="currentColor"
    />
  ),
  pause: (
    <g fill="currentColor" stroke="none">
      <rect x="5" y="4" width="5" height="16" rx="1" />
      <rect x="14" y="4" width="5" height="16" rx="1" />
    </g>
  ),
  volume: (
    <>
      <path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
    </>
  ),
  mute: <path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6" />,
  orbit: (
    <>
      <path d="M6 9.1C3 10 1.5 11.3 1.5 13s1.7 3.1 5.2 3.9M18 9.1c3 .9 4.5 2.2 4.5 3.9 0 2.7-4.7 4.7-10.5 4.7H9m3.1-3-3.1 3 3.1 2.8" />
      <path d="m7.5 6.3 4.5-2.6 4.5 2.6v5.2L12 14l-4.5-2.5zM7.5 6.3 12 9l4.5-2.7M12 9v5" />
    </>
  ),
  menu: <path d="M3 8h18M3 16h18" />,
  close: <path d="m5 5 14 14M5 19 19 5" />,
  export: <path d="M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5" />,
  reset: <path d="M4 4v6h6M4.5 10a8 8 0 1 1 .8 6" />,
  clear: <path d="M4 6h16m-11 0V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7" />,
}
export default function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {glyphs[name]}
    </svg>
  )
}
