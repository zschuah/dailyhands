export const FRAME_TOP = 35;
export const FRAME_HEIGHT = 250;
export const VIEWBOX = `0 ${FRAME_TOP} 400 ${FRAME_HEIGHT}`;
export const FRAME = { top: FRAME_TOP, height: FRAME_HEIGHT };

export const readStore = () => {
  let text = "rest";
  return {
    get textContent() {
      return text;
    },
    set textContent(value: string) {
      text = value == null ? "" : String(value);
    },
  };
};
