// Stroke-center samples from the supplied radial chromagram, inside to outside.
// Converted from the screenshot's embedded display profile to canvas sRGB,
// then sunk slightly so the reds sit closer to the dark reference.
const DARKEN = 0.84;
const WHITE_INDEX = 7;

export const REFERENCE_BANDS = [
  "b81700", "ffd4a3", "820800", "860800", "ff5618", "ff581b",
  "820800", "ffffff", "8a0900", "ffcf9c", "930b00", "b41501",
].map((hex, index) => [0, 2, 4].map((offset) => {
  const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return index === WHITE_INDEX ? value : value * DARKEN;
}));

export const SIGIL_COLORS = {
  white: REFERENCE_BANDS[WHITE_INDEX],
  cream: REFERENCE_BANDS[1],
  maroon: REFERENCE_BANDS[2],
  deepRed: REFERENCE_BANDS[0],
  brightRed: REFERENCE_BANDS[4],
};