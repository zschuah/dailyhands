const RING_SEGMENTS = 5;
const RING_RADIUS = 17;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_GAP_DEGREES = 22;
const RING_SEGMENT_ANGLE = 360 / RING_SEGMENTS;
const RING_SEGMENT_LENGTH =
  RING_CIRCUMFERENCE * ((RING_SEGMENT_ANGLE - RING_GAP_DEGREES) / 360);

type Props = {
  progress: number;
};

const StreakRing = ({ progress }: Props) => (
  <svg
    viewBox="0 0 40 40"
    className="absolute inset-0 h-full w-full"
    aria-hidden="true"
  >
    {Array.from({ length: RING_SEGMENTS }, (_, index) => {
      const fraction = Math.max(0, Math.min(1, progress - index));
      const filledLength = fraction * RING_SEGMENT_LENGTH;
      const transform = `rotate(${
        index * RING_SEGMENT_ANGLE - 90 + RING_GAP_DEGREES / 2
      } 20 20)`;

      return (
        <g key={index} transform={transform}>
          <circle
            cx="20"
            cy="20"
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${RING_SEGMENT_LENGTH} ${
              RING_CIRCUMFERENCE - RING_SEGMENT_LENGTH
            }`}
            className="text-base-content/15"
          />
          <circle
            cx="20"
            cy="20"
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            className="text-orange-500"
            style={{
              strokeDasharray: `${filledLength} ${
                RING_CIRCUMFERENCE - filledLength
              }`,
              opacity: filledLength > 0 ? 1 : 0,
              transition:
                "stroke-dasharray 500ms ease-out, opacity 150ms ease-out",
              transitionDelay: `${index * 80}ms`,
            }}
          />
        </g>
      );
    })}
  </svg>
);

export default StreakRing;
