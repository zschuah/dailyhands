import { PiArrowSquareOut } from "react-icons/pi";
import type { SignProps } from "~/utils/types";

type Props = {
  title: string;
  words: SignProps[];
};

const WordMenuCard = ({ title, words }: Props) => {
  return (
    <section className="w-full max-w-md bg-base-200 rounded-2xl shadow-md p-6">
      <h2 className="text-center text-xl font-semibold mb-2">{title}</h2>
      <ul className="menu w-full">
        {words.map((word) => (
          <li key={word.id}>
            <a
              href={word.link}
              target="_blank"
              rel="noreferrer"
              className="justify-center gap-2 text-lg md:text-xl"
            >
              <span>{word.name}</span>
              <PiArrowSquareOut
                className="text-lg opacity-60"
                aria-hidden="true"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default WordMenuCard;
