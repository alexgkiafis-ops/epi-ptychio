/* The yard's colours. Walls, doors and kerbs were measured from the photos (docs/department.md).
   The afternoon is one colour, as in demos/stop-motion.html: a gold sky, gold haze and a gold distance,
   so that a blue-grey pigeon in red shoes stands out against all of it. Shade leans to violet. */
export const C = {
  sky: '#ffc42b', haze: '#ffe08a', ink: '#1c1208',
  cream: '#e7d0a9', peach: '#fbce9d', white: '#f6f1e4',
  green: '#32554e', greenDark: '#1f3a36',
  ochre: '#a98048', orange: '#e8722a', stone: '#c5bbae', stoneLine: '#e9b93a',
  soil: '#6e4a2e', leaf: '#5d7a34', conifer: '#3c5a34', rust: '#a87a2a',
  navy: '#26364f', silver: '#a9b8bd', stripe: '#f2b821', red: '#d8321f', graffiti: '#7cc4d6',

  /* Ground */
  tile: '#dcc394', kerb: '#c79a4e', asphalt: '#9a8a7c', wet: '#6d6480',
  /* Windows, and the one classroom with its lights on */
  glass: '#2c4a58', glassLight: '#6c98a0', glow: '#fff1a8', lamp: '#ffd45e',
  /* Far away */
  ridge: '#f3a660', ridgeShade: '#d98a6a', pine: '#8d8a32', pineDark: '#6f7029', iron: '#3a3f3a'
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** A colour part of the way to another. */
export const mix = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');

/** A colour seen through k of the afternoon haze. Things beyond the yard have it painted in. */
export const far = (colour, k) => mix(colour, C.haze, k);
