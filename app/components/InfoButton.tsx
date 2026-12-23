import { PiInfo } from "react-icons/pi";

type Props = {
  href?: string;
  disabled?: boolean;
};

const InfoButton = ({ href, disabled }: Props) => {
  return (
    <div
      className="inline-block md:tooltip md:tooltip-bottom"
      data-tip={disabled ? undefined : "View description and variants"}
    >
      <button
        type="button"
        className="btn btn-square btn-info"
        onClick={() => window.open(href, "_blank")}
        disabled={disabled}
      >
        <PiInfo className="text-2xl" />
      </button>
    </div>
  );
};

export default InfoButton;
