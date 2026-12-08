/**
 * One stroke weight, one corner treatment, one 24-grid. Icons here are quiet by
 * design — the primary is spent on data, not on decoration.
 */
export type IconName =
  | 'grid'
  | 'clipboard'
  | 'globe'
  | 'box'
  | 'doc'
  | 'clock'
  | 'chart'
  | 'truck'
  | 'wallet'
  | 'bell'
  | 'search'
  | 'plus'
  | 'minus'
  | 'check'
  | 'x'
  | 'chevronRight'
  | 'chevronDown'
  | 'chevronLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'download'
  | 'printer'
  | 'logout'
  | 'alert'
  | 'sparkle'
  | 'users'
  | 'refresh'
  | 'filter'
  | 'trophy'
  | 'command'
  | 'lock'
  | 'eye'
  | 'eyeOff'
  | 'pencil'
  | 'grip'
  | 'calendar'
  | 'camera'
  | 'pin'
  | 'home'
  | 'briefcase'
  | 'megaphone'
  | 'book'
  | 'gear'
  | 'receipt'
  | 'coins'
  | 'shield'
  | 'user'
  | 'userPlus'
  | 'userMinus'
  | 'swap'
  | 'copy'
  | 'send'
  | 'file'
  | 'plane'
  | 'store'
  | 'info'
  | 'checkCircle'
  | 'paperclip'
  | 'arrowRight'
  | 'moon'
  | 'sun'
  | 'heart'
  | 'list'
  | 'chevronUp'
  | 'fingerprint'
  | 'arrowUpRight'
  | 'play'
  | 'pause'
  | 'cake'
  | 'droplet'

const paths: Record<IconName, JSX.Element> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  clipboard: (
    <>
      <path d="M9 4h6v3H9z" />
      <path d="M9 5.5H6.5A1.5 1.5 0 0 0 5 7v12a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V7a1.5 1.5 0 0 0-1.5-1.5H15" />
      <path d="m8.5 13 2.2 2.2 4.8-4.8" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.2 2.4 3.3 5.4 3.3 8.5S14.2 18.1 12 20.5c-2.2-2.4-3.3-5.4-3.3-8.5S9.8 5.9 12 3.5Z" />
    </>
  ),
  box: (
    <>
      <path d="M12 3.2 20 7.4v9.2L12 20.8 4 16.6V7.4Z" />
      <path d="m4 7.4 8 4.2 8-4.2M12 11.6v9.2" />
    </>
  ),
  doc: (
    <>
      <path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5Z" />
      <path d="M14 3.5V7.5H18M9 12.5h6M9 16h4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.5h16" />
      <path d="M6.5 16V11M11 16V6.5M15.5 16v-6M20 16v-8" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6.5h10v9H3zM13 9.5h4l3 3v3h-7z" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H18a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 18 18H5.5A1.5 1.5 0 0 1 4 16.5Z" />
      <path d="M15.5 12h2.5M4 9.5h15.5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 16.5H6l1.4-2.2V11a4.6 4.6 0 0 1 9.2 0v3.3Z" />
      <path d="M10.2 19.2a2 2 0 0 0 3.6 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  minus: <path d="M5.5 12h13" />,
  check: <path d="m5.5 12.5 4.2 4.2L18.5 8" />,
  x: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  chevronRight: <path d="m9.5 5.5 7 6.5-7 6.5" />,
  chevronDown: <path d="m5.5 9.5 6.5 7 6.5-7" />,
  chevronLeft: <path d="m14.5 5.5-7 6.5 7 6.5" />,
  arrowUp: <path d="M12 19V5.5M6 11l6-5.5 6 5.5" />,
  arrowDown: <path d="M12 5v13.5M6 13l6 5.5 6-5.5" />,
  download: (
    <>
      <path d="M12 4v10M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4.5 17.5v1.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-1.5" />
    </>
  ),
  printer: (
    <>
      <path d="M7 9V4.5h10V9M7 18H5.5A1.5 1.5 0 0 1 4 16.5v-5A1.5 1.5 0 0 1 5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H17" />
      <path d="M7 14h10v5.5H7z" />
    </>
  ),
  logout: (
    <>
      <path d="M14 7.5V5.5a1 1 0 0 0-1-1H5.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H13a1 1 0 0 0 1-1v-2" />
      <path d="M9.5 12h10M16 8.5l3.5 3.5L16 15.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5 21 19.5H3Z" />
      <path d="M12 10v4M12 16.6v.1" />
    </>
  ),
  sparkle: <path d="M12 4.5 13.8 10 19.5 12 13.8 14 12 19.5 10.2 14 4.5 12 10.2 10Z" />,
  users: (
    <>
      <circle cx="9.5" cy="9" r="3.2" />
      <path d="M4 19c0-3 2.5-4.6 5.5-4.6S15 16 15 19" />
      <path d="M16 6.6a3.2 3.2 0 0 1 0 5.6M17.5 14.8c1.7.6 2.5 2 2.5 4.2" />
    </>
  ),
  refresh: (
    <>
      <path d="M19 12a7 7 0 1 1-2.1-5" />
      <path d="M19.5 4.5V9H15" />
    </>
  ),
  filter: <path d="M4 6h16l-6 7v5.5l-4 1.5V13Z" />,
  trophy: (
    <>
      <path d="M8 4.5h8v5a4 4 0 0 1-8 0Z" />
      <path d="M8 6H5.5v1.5A3 3 0 0 0 8 10.4M16 6h2.5v1.5A3 3 0 0 1 16 10.4" />
      <path d="M12 13.5V17M9 19.5h6" />
    </>
  ),
  command: (
    <path d="M8.5 6a2 2 0 1 0-2 2h11a2 2 0 1 0-2-2v12a2 2 0 1 0 2-2h-11a2 2 0 1 0 2 2Z" />
  ),
  lock: (
    <>
      <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.75 12 5.75 21.5 12 21.5 12 18 18.25 12 18.25 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M10.6 6a9.6 9.6 0 0 1 1.4-.1c6 0 9.5 6.1 9.5 6.1a17 17 0 0 1-2.6 3.4M6.3 7.8A16.6 16.6 0 0 0 2.5 12S6 18.1 12 18.1a9.3 9.3 0 0 0 3.6-.7" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m3.5 3.5 17 17" />
    </>
  ),
  // A drag handle: two columns of three dots.
  grip: (
    <g fill="currentColor" stroke="none">
      <circle cx="9" cy="6" r="1.3" />
      <circle cx="15" cy="6" r="1.3" />
      <circle cx="9" cy="12" r="1.3" />
      <circle cx="15" cy="12" r="1.3" />
      <circle cx="9" cy="18" r="1.3" />
      <circle cx="15" cy="18" r="1.3" />
    </g>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9v10.5h12V9" />
      <path d="M10 19.5v-5h4v5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1Z" />
      <path d="M16.5 9.5a3.5 3.5 0 0 1 0 5M19 7a7 7 0 0 1 0 10" />
    </>
  ),
  book: (
    <>
      <path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h5v15H6a1.5 1.5 0 0 0-1.5 1.5Z" />
      <path d="M19.5 5.5A1.5 1.5 0 0 0 18 4h-5v15h5a1.5 1.5 0 0 1 1.5 1.5Z" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M5.99 5.99l1.56 1.56M16.45 16.45l1.56 1.56M3.5 12h2.2M18.3 12h2.2M5.99 18.01l1.56-1.56M16.45 7.55l1.56-1.56" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3Z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="9.5" cy="7" rx="5.5" ry="2.5" />
      <path d="M4 7v4c0 1.4 2.5 2.5 5.5 2.5S15 12.4 15 11V7" />
      <path d="M9 16.2c.2 1.3 2.6 2.3 5.5 2.3 3 0 5.5-1.1 5.5-2.5v-4c0-1.2-1.8-2.2-4.3-2.4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  userPlus: (
    <>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.6 0 3 .5 4.2 1.4M18 13.5v6M15 16.5h6" />
    </>
  ),
  userMinus: (
    <>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.6 0 3 .5 4.2 1.4M15 16.5h6" />
    </>
  ),
  swap: (
    <>
      <path d="M5 8.5h13l-3.5-3.5M19 15.5H6l3.5 3.5" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  send: (
    <>
      <path d="M4 12 20 4l-4.5 16-3.5-6.5Z" />
      <path d="m12 13.5 8-9.5" />
    </>
  ),
  file: (
    <>
      <path d="M6.5 3.5h7l4 4v13h-11Z" />
      <path d="M13.5 3.5v4h4M9 12.5h6M9 16h6" />
    </>
  ),
  plane: (
    <>
      <path d="M10.5 13.5 4 11l1.5-1.5 6.5.8L16.5 5.8a1.8 1.8 0 0 1 2.6 2.6L14.6 13l.8 6.5L14 21l-2.5-6.5-3.2 3.2.3 2L7.4 21l-1.2-3.2L3 16.6l1.3-1.2 2 .3Z" />
    </>
  ),
  store: (
    <>
      <path d="M4.5 9.5 6 4.5h12l1.5 5" />
      <path d="M4.5 9.5c0 1.4 1.1 2.5 2.5 2.5S9.5 10.9 9.5 9.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5" />
      <path d="M6 12v7.5h12V12M10 19.5v-4h4v4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.1" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5" />
    </>
  ),
  paperclip: (
    <>
      <path d="m19 11.5-7 7a4.5 4.5 0 0 1-6.4-6.4l7.6-7.6a3 3 0 0 1 4.2 4.2l-7.4 7.4a1.5 1.5 0 0 1-2.1-2.1l6.8-6.8" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" />
    </>
  ),
  moon: (
    <>
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
  heart: (
    <>
      <path d="M12 19.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10Z" />
    </>
  ),
  list: (
    <>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <circle cx="5" cy="6.5" r="0.9" />
      <circle cx="5" cy="12" r="0.9" />
      <circle cx="5" cy="17.5" r="0.9" />
    </>
  ),
  chevronUp: (
    <>
      <path d="m6 15 6-6 6 6" />
    </>
  ),
  arrowUpRight: (
    <>
      <path d="M7 17 17 7M8.5 7H17v8.5" />
    </>
  ),
  play: (
    <>
      <path d="M8 5.5v13l10.5-6.5L8 5.5Z" />
    </>
  ),
  pause: (
    <>
      <path d="M9 5.5v13M15 5.5v13" />
    </>
  ),
  cake: (
    <>
      <path d="M4.5 20.5h15M5.5 20.5v-6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6" />
      <path d="M5.5 16c1.2 1 2.4 1 3.6 0s2.4-1 3.6 0 2.4 1 3.6 0 1.5-.7 1.6-.8M12 12.5V9.5M12 6.8c-.8-.6-.8-1.7 0-2.8.8 1.1.8 2.2 0 2.8Z" />
    </>
  ),
  droplet: (
    <>
      <path d="M12 3.5c3.4 4.1 5.5 7.2 5.5 9.9a5.5 5.5 0 0 1-11 0c0-2.7 2.1-5.8 5.5-9.9Z" />
    </>
  ),
  fingerprint: (
    <>
      <path d="M7.5 18.5c1.5-2 2-4 2-6.5a2.5 2.5 0 0 1 5 0c0 2.6-.5 5-1.6 7.2" />
      <path d="M5 15.5c.6-1.2 1-2.6 1-4a6 6 0 0 1 12 0c0 1.6-.2 3.2-.6 4.7" />
      <path d="M12 12c0 3-.8 5.6-2.4 7.8" />
    </>
  ),
  pencil: (
    <>
      <path d="M15.2 5.2 18.8 8.8" />
      <path d="M4.5 19.5 5.3 15.6 16.4 4.5a1.8 1.8 0 0 1 2.6 0l.5.5a1.8 1.8 0 0 1 0 2.6L8.4 18.7Z" />
    </>
  ),
}

export function Icon({
  name,
  className = 'h-4 w-4',
  strokeWidth = 1.6,
  style,
}: {
  name: IconName
  className?: string
  strokeWidth?: number
  style?: React.CSSProperties
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
