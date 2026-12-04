// The supplied twelve-band palette, left to right, used exactly as given.
const WHITE_INDEX = 1;
const toRgb = (hex) => [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);

export const REFERENCE_BANDS = [
  "e87936", "f4f3f5", "e87936", "f5a05a", "e87936", "c83d32",
  "c83d32", "f5a05a", "c83d32", "f5a05a", "c83d32", "e87936",
].map(toRgb);

// Every distinct hue supplied, weighted evenly so the drifting dots show the
// whole palette instead of collapsing onto a single colour.
export const SPECK_BANDS = [
  "e87936", "e87936", "f4f3f5", "f5a05a", "c83d32",
].map(toRgb);

export const SIGIL_COLORS = {
  white: REFERENCE_BANDS[WHITE_INDEX],
  cream: REFERENCE_BANDS[7],
  maroon: REFERENCE_BANDS[5],
  deepRed: REFERENCE_BANDS[5],
  brightRed: REFERENCE_BANDS[0],
};