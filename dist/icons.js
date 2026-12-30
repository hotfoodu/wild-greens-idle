const paths = {
  hand: '<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-4a1.5 1.5 0 0 1 3 0v7c0 8-8 10-12 4L3 14a1.5 1.5 0 0 1 2-2l3 3"/>',
  shovel: '<path d="M10 2h4v5h-4zM12 7v8M7 14h10v4l-5 5-5-5z"/>',
  hoe: '<path d="m4 22 11-18M8 4l11 6 3-5-11-4Z"/>',
  sickle: '<path d="m6 22 8-15M10 5c6-4 11-1 11 5-4-4-7-3-11-3Z"/>',
  scythe: '<path d="m4 23 11-20M10 5c7-4 13 0 13 6-5-5-9-3-13-3M7 12c-5-1-6 3-5 6 2-3 4-3 7-3"/>',
  mower:
    '<path d="m4 2 5 11h8l4 6H5l2-6M10 15h5"/><circle cx="6" cy="20" r="2"/><circle cx="19" cy="20" r="2"/>',
  tractor:
    '<path d="M8 15V4h9v11M10 4V2h9M8 10h9l4 3v5h-4M1 17v-5h5"/><circle cx="8" cy="18" r="5"/><circle cx="20" cy="20" r="3"/>',
  soil: '<path d="M3 21c5-3 13-3 18 0M12 18V8m0 6C4 14 3 8 4 6c6 0 8 3 8 8Zm0-4c0-6 3-8 8-8 0 5-2 8-8 8Z"/>',
  basket: '<path d="m3 10 3 11h12l3-11ZM2 10h20M7 10c0-9 10-9 10 0M8 14l1 4m3-4v4m4-4-1 4M5 15h14"/>',
  helper:
    '<path d="M4 7h16M7 7c0-6 10-6 10 0M8 8a4 4 0 0 0 8 0M7 21l2-8h6l2 8M9 21v2m6-2v2M7 14l-4 4m14-4 4 4"/>',
  sheep:
    '<path d="M6 17c-5-1-5-7-1-8-1-4 5-6 7-3 3-2 7 0 6 4m-12 7 1 5m7-5v5"/><ellipse cx="18" cy="13" rx="4" ry="5"/><path d="m15 9-2-2m7 2 2-2M7 18h8"/>',
  drone:
    '<rect x="8" y="9" width="8" height="7" rx="2"/><path d="m8 11-4-5m12 5 4-5M1 5h7m8 0h7M4 3v4m16-4v4M10 16l-2 4m6-4 2 4m-5-8h2"/>',
};
export const icon = (name) =>
  `<svg viewBox="0 0 26 26" aria-hidden="true">${paths[name] || paths.hand}</svg>`;
