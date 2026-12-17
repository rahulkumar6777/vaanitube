const paths = {
  bell: 'M5 10a7 7 0 0 1 14 0v3l2 4H3l2-4zM10 20a2.5 2.5 0 0 0 4 0M12 2v1',
  discord: 'M7 5l3-1 1 2h2l1-2 3 1c2 2 4 7 4 12l-5 3-2-3h-4l-2 3-5-3C3 12 5 7 7 5zM9 11v2m6-2v2',
  legal: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6',
  audit: 'M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v5l3 2',
  edit: 'M14 5l5 5M4 20l5-1L21 7l-4-4L5 15z',
  external: 'M14 3h7v7m0-7L10 14M9 5H4v15h15v-5',
  filter: 'M3 6h4m4 0h10M3 17h10m4 0h4M7 3h4v6H7zM13 14h4v6h-4z',
  previous: 'M15 5l-7 7 7 7',
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  flags: 'M5 21V4c6-5 8 5 15 0v10c-7 5-9-5-15 0',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  mail: 'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM3 6l9 7 9-7',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2m6 5v2',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden: 'M3 3l18 18M10 5c6-1 10 4 12 7l-3 4M6 7l-4 5c3 5 8 9 15 6m-8-8a3 3 0 0 0 4 4',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  next: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  shield: 'm12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8.5 12l2.5 2.5 5-5',
  check: 'm4.5 12 5 5 10-10',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M5 19 19 5',
  refresh: 'M20 10a8.5 8.5 0 0 0-14.2-4L3 9m0-6v6h6m-5 5a8.5 8.5 0 0 0 14.2 4l2.8-3m0 6v-6h-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5m0-4v.1',
  logout: 'M10 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h6M9 12h12m-5-5 5 5-5 5',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  traffic: 'M3 5h14l-3-3m3 3-3 3M21 19H7l3 3m-3-3 3-3M3 12h18',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 0v4m0 8 3-3m3-3 2-2',
  error: 'M10 4Q12 1 14 4l8 14q1 3-2 3H4q-3 0-2-3ZM12 9v5m0 3v.1',
  mongodb: 'M12 2C8 7 3 13 12 20 21 13 16 7 12 2Zm0 10v10',
  redis: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  storage: 'M7 19a5 5 0 0 1-.6-10A7 7 0 0 1 20 11a4.2 4.2 0 0 1-1.4 8z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  registration: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M20 6v6m-3-3h6',
  channelCreation: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  videoUpload: 'M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5',
  payments: 'M2 5h20v14H2zM2 10h20M6 15h3',
  comments: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Zm2 5h10M7 13h6',
  liveStreaming: 'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7.5 7.5a6 6 0 0 0 0 9m9 0a6 6 0 0 0 0-9M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14',
  plus: 'M4 12h16M12 4v16',
}

export function Icon({ name, size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={paths[name] || paths.flags} />
    </svg>
  )
}

export function Brand() {
  return <span className="brand"><img src="/vaani.svg" alt="" />VaaniTube</span>
}
