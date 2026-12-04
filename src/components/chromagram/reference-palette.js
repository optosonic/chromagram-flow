// The supplied twelve-band palette, left to right, used exactly as given.
const WHITE_INDEX = 1;
const toRgb = (hex) => [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);

export const REFERENCE_BANDS = [
  "ff7633", "ffffff", "ff7633", "ff9e58", "ff7633", "f23b1a",
  "f23b1a", "fbf2d5", "f23b1a", "fbf2d5", "f23b1a", "ff7633",
].map(toRgb);

// Every distinct hue supplied, weighted evenly so the drifting dots show the
// whole palette instead of collapsing onto a single colour.
export const SPECK_BANDS = [
  "ff7633", "ffffff", "ff9e58", "f23b1a", "fbf2d5",
].map(toRgb);

export const SIGIL_COLORS = {
  white: REFERENCE_BANDS[WHITE_INDEX],
  cream: REFERENCE_BANDS[7],
  maroon: REFERENCE_BANDS[5],
  deepRed: REFERENCE_BANDS[5],
  brightRed: REFERENCE_BANDS[0],
};