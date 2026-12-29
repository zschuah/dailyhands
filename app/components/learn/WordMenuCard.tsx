import { PiArrowSquareOut, PiCheckCircleFill } from "react-icons/pi";
import type { SignProps } from "~/utils/types";

type Props = {
  title: string;
  words: SignProps[];
  unlockedIds?: Set<string>;
};

const WordMenuCard = ({ title, words, unlockedIds }: Props) => {
  return (
    <section className="w-full max-w-md bg-base-200 rounded-2xl shadow-md p-6">
      <h2 className="text-center text-xl font-semibold mb-2">{title}</h2>
      <ul className="menu w-full">
        {words.map((word) => {
          const isUnlocked = unlockedIds?.has(word.id) ?? false;

          return (
            <li key={word.id}>
              <a
                href={word.link}
                target="_blank"
                rel="noreferrer"
                className="justify-center gap-2 text-lg md:text-xl"
              >
                {isUnlocked && (
                  <PiCheckCircleFill
                    className="text-lg text-success shrink-0"
                    role="img"
                    aria-label="Learned"
                  />
                )}
                <span>{word.name}</span>
                <PiArrowSquareOut
                  className="text-lg opacity-60"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default WordMenuCard;
