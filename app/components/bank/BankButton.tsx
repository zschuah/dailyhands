import { useClickAway } from "@uidotdev/usehooks";
import { useState } from "react";
import { PiArrowSquareOut, PiLockFill } from "react-icons/pi";
import { twMerge } from "tailwind-merge";
import { IS_DEV } from "~/utils/constants";
import type { SignProps } from "~/utils/types";

type Props = {
  sign: SignProps;
  isLocked: boolean;
  isOpen: boolean;
  handleToggleVisible: (id: string) => void;
  hasClickedGif: boolean;
  setHasClickedGif: (hasClickedGif: boolean) => void;
};

const BankButton = ({
  sign,
  isLocked,
  isOpen,
  handleToggleVisible,
  hasClickedGif,
  setHasClickedGif,
}: Props) => {
  const [isGifLoading, setIsGifLoading] = useState(true);
  const [isStaticLoading, setIsStaticLoading] = useState(true);

  const ref = useClickAway<HTMLDivElement>(() => {
    if (isOpen) {
      handleToggleVisible(sign.id);
    }
  });

  const handleButtonClick = () => {
    // Vercel tracking of page views
    // navigate(`/bank/${encodeURIComponent(sign.name)}`, {
    //   replace: true,
    //   preventScrollReset: true,
    // });

    handleToggleVisible(sign.id);
  };

  return (
    <div
      ref={ref}
      onClick={handleButtonClick}
      className={twMerge("btn relative min-h-fit", isOpen && "btn-active z-10")}
    >
      {isOpen &&
        (isLocked ? (
          <div
            className={twMerge(
              "absolute top-0 translate-y-[-105%] z-10 w-[70vw] md:w-56",
              "bg-base-100 text-base-content rounded-xl shadow-lg p-4 text-left",
            )}
          >
            <p className="flex items-center gap-1 font-semibold">
              <PiLockFill aria-hidden="true" />
              <span>This word is locked.</span>
            </p>
            <p className="text-sm mt-1">Learn to unlock it.</p>
            <a
              href={sign.link}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="link link-primary inline-flex items-center gap-1 mt-2"
            >
              View on the NTU sign bank
              <PiArrowSquareOut aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div
            className={twMerge(
              "absolute top-0 translate-y-[-105%] w-[70vw] md:w-[140%]",
              "aspect-video rounded-lg shadow-lg overflow-hidden",
            )}
          >
            {isGifLoading && <div className="skeleton w-full h-full"></div>}

            {!hasClickedGif && (
              <div
                className={twMerge(
                  "absolute inset-0 bg-neutral/50 grid place-items-center",
                  "pointer-events-none @container",
                )}
              >
                <p className="text-2xl @2xs:text-3xl w-4/5 text-neutral-content">
                  Click for more info
                </p>
              </div>
            )}

            <a
              href={sign.link}
              target="_blank"
              onClick={(e) => {
                e.stopPropagation();
                setHasClickedGif(true);
              }}
            >
              <img
                className="h-full w-full object-cover"
                src={sign.images.imageAnimated}
                alt={sign.name}
                onLoad={() => setIsGifLoading(false)}
              />
            </a>
          </div>
        ))}

      {isOpen && !isLocked && IS_DEV && (
        <div
          className={twMerge(
            "absolute bottom-0 translate-y-[105%] w-[70vw] md:w-[120%]",
            "aspect-video rounded-lg shadow-lg overflow-hidden",
          )}
        >
          {isStaticLoading && <div className="skeleton w-full h-full"></div>}

          <img
            className="h-full w-full object-cover"
            src={sign.images.imageStatic}
            alt={sign.name}
            onLoad={() => setIsStaticLoading(false)}
          />
        </div>
      )}

      <div
        className={twMerge(
          "flex items-center gap-1",
          isLocked && "opacity-50 grayscale",
        )}
      >
        <span>{sign.name}</span>
        {sign.tags && <span>*</span>}
        {isLocked && <PiLockFill className="text-base" aria-hidden="true" />}
      </div>
    </div>
  );
};

export default BankButton;
