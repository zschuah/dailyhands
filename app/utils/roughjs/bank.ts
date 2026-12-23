// Shape data for the Bank hover sketch, in the 240 × 240 box shared with the
// other figures. Traced from the Phosphor PiBankFill icon (256 viewBox, scaled
// 0.9375); colours are emoji-style rather than button colours.

export const BANK_PALETTE = {
  stone: "#C9BCA2",
  shade: "#A89A7E",
  slate: "#5B6B7B",
  outline: "#2D3640",
  highlight: "#F7F4EC",
};

export const BANK = {
  pediment: "M 120 30 L 226 100 L 14 100 Z",
  entablature: "M 28 100 L 212 100 L 212 120 L 28 120 Z",
  columnLeft: "M 45 120 L 90 120 L 90 180 L 45 180 Z",
  columnMiddle: "M 105 120 L 135 120 L 135 180 L 105 180 Z",
  columnRight: "M 150 120 L 195 120 L 195 180 L 150 180 Z",
  base: "M 8 186 L 232 186 L 232 202 L 8 202 Z",
  shadows: [
    "M 76 120 L 90 120 L 90 180 L 76 180 Z",
    "M 122 120 L 135 120 L 135 180 L 122 180 Z",
    "M 181 120 L 195 120 L 195 180 L 181 180 Z",
  ],
  flutes: [
    "M 58 130 L 58 170",
    "M 68 130 L 68 170",
    "M 116 130 L 116 170",
    "M 125 130 L 125 170",
    "M 162 130 L 162 170",
    "M 172 130 L 172 170",
  ],
  highlight: "M 36 94 L 105 49",
};
