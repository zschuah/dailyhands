// Shape data for the Learn (graduation cap) hover sketch, in the 240 × 240 box
// shared with the other figures. Traced from app/assets/graduation-cap.webp
// (Noto-style 3D emoji); colours are emoji-style rather than button colours.

export const CAP_PALETTE = {
  board: "#3F3F3F",
  boardOutline: "#1C1C1C",
  base: "#343434",
  darkBand: "#242424",
  baseOutline: "#1C1C1C",
  bevel: "#8C8C8C",
  bevelOutline: "#565656",
  button: "#7A7A7A",
  buttonOutline: "#3A3A3A",
  tassel: "#F4B71B",
  tasselOutline: "#B07410",
};

export const CAP = {
  board: "M 118 25 L 232 92 L 121 156 L 8 91 Z",
  base: "M 56 132 C 56 127 59 124 64 124 L 182 122 C 185 122 187 124 187 127 L 187 150 C 187 163 181 173 170 181 C 154 191 138 197 120 197 C 100 197 80 190 66 179 C 59 173 56 165 56 156 Z",
  darkBand: "M 58 127 L 121 161 L 186 124 L 187 137 L 122 175 L 60 141 Z",
  bevelLeft: "M 8 91 L 121 156 L 119 162 L 6 97 Z",
  bevelRight: "M 121 156 L 232 92 L 234 98 L 123 162 Z",
  button:
    "M 118 68 C 121.9 68 125 71.1 125 75 C 125 78.9 121.9 82 118 82 C 114.1 82 111 78.9 111 75 C 111 71.1 114.1 68 118 68 Z",
  tassel:
    "M 108.3 79.2 L 110.2 80.2 L 110.6 84.8 L 93.8 96.1 L 114.8 87.7 L 123.8 88.1 L 129.8 84.4 L 126.1 90.5 L 63.8 119.5 L 57.7 124.7 L 55.8 128.9 L 54.4 144.8 L 59.1 154.7 L 54.8 162.2 L 59.5 183.3 L 61.9 227.3 L 58.6 228.3 L 56.7 224.5 L 52 229.2 L 46.4 228.3 L 44.1 225 L 42.2 228.3 L 39.8 227.8 L 38.9 206.3 L 34.2 222.2 L 30.5 225 L 36.1 204.4 L 39.8 180 L 43.1 171.6 L 43.6 161.7 L 40.3 157.5 L 39.8 152.3 L 44.5 144.8 L 44.5 123.8 L 46.4 119.1 L 53.9 112.5 Z",
  knotLine: "M 41 166 C 46 170 54 170 59 166",
  fringeStrands: [
    "M 46 172 L 43 226",
    "M 51 172 L 51 227",
    "M 56 172 L 58 225",
  ],
};
