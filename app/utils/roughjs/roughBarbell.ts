// Shape data for the Practice (barbell) hover sketch, in the 240 × 240 box
// shared with the other figures. Mirrors the Phosphor PiBarbell icon; colours
// are emoji-style rather than button colours.

export const BARBELL_PALETTE = {
  plate: "#8E9AAD",
  plateOutline: "#3D4657",
  bar: "#4A5568",
  barOutline: "#2F3745",
  shade: "#68758A",
  highlight: "#CBD4E0",
};

export const BARBELL = {
  bar: "M 22 113 L 218 113 L 218 127 L 22 127 Z",
  outerLeft: "M 26 78 L 52 78 L 52 162 L 26 162 Z",
  outerRight: "M 188 78 L 214 78 L 214 162 L 188 162 Z",
  innerLeft: "M 58 52 L 96 52 L 96 188 L 58 188 Z",
  innerRight: "M 144 52 L 182 52 L 182 188 L 144 188 Z",
  shadows: [
    "M 26 146 L 52 146 L 52 162 L 26 162 Z",
    "M 188 146 L 214 146 L 214 162 L 188 162 Z",
    "M 58 172 L 96 172 L 96 188 L 58 188 Z",
    "M 144 172 L 182 172 L 182 188 L 144 188 Z",
    "M 22 122 L 218 122 L 218 127 L 22 127 Z",
  ],
  highlights: [
    "M 29 82 L 49 82",
    "M 191 82 L 211 82",
    "M 61 56 L 93 56",
    "M 147 56 L 179 56",
    "M 99 116 L 141 116",
  ],
};
