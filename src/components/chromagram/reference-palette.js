// Stroke-center samples from the supplied radial chromagram, inside to outside.
// The terracotta is used exactly as supplied and never darkened, so it cannot
// drift towards the neighbouring university's deeper red.
const TERRACOTTA = "cb4b32";
const WHITE_INDEX = 7;

export const REFERENCE_BANDS = [
  TERRACOTTA, "ffd4a3", TERRACOTTA, TERRACOTTA, "ff5618", "ff581b",
  TERRACOTTA, "ffffff", TERRACOTTA, "ffcf9c", TERRACOTTA, TERRACOTTA,
].map((hex) => [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255));

export const SIGIL_COLORS = {
  white: REFERENCE_BANDS[WHITE_INDEX],
  cream: REFERENCE_BANDS[1],
  maroon: REFERENCE_BANDS[2],
  deepRed: REFERENCE_BANDS[0],
  brightRed: REFERENCE_BANDS[4],
};