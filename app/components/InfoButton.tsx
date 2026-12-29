import { PiInfo } from "react-icons/pi";
import { twMerge } from "tailwind-merge";

type Props = {
  href?: string;
  disabled?: boolean;
};

const InfoButton = ({ href, disabled }: Props) => {
  const isDisabled = disabled || !href;

  return (
    <div
      className="inline-block md:tooltip md:tooltip-bottom"
      data-tip={isDisabled ? undefined : "View description and variants"}
    >
      <a
        href={isDisabled ? undefined : href}
        target="_blank"
        rel="noopener noreferrer"
        className={twMerge(
          "btn btn-square btn-info",
          isDisabled && "btn-disabled",
        )}
      >
        <PiInfo className="text-2xl" />
      </a>
    </div>
  );
};

export default InfoButton;
