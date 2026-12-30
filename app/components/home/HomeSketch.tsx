import { useEffect, useRef } from "react";
import SketchCanvas from "~/components/roughjs/SketchCanvas";
import { SKETCHES, type SketchFigure } from "~/utils/roughjs/specs";

const FIRST_DELAY = 500;

type Props = {
  figure: SketchFigure;
};

const HomeSketch = ({ figure }: Props) => {
  // Only the very first page-load hand waits for the card's fadeIn; every
  // later hover switch starts immediately from a blank canvas.
  const hasPlayedOnce = useRef(false);
  const delay = !hasPlayedOnce.current && figure === "hand" ? FIRST_DELAY : 0;

  useEffect(() => {
    hasPlayedOnce.current = true;
  }, []);

  return (
    <SketchCanvas spec={SKETCHES[figure]} className="w-60 h-60" delay={delay} />
  );
};

export default HomeSketch;
