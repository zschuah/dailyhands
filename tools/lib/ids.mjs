import { hash } from "hash-it";

/**
 * Faithful replica of `generateId` from [app/utils/helpers.ts].
 *
 * IDs are derived from the display name, so the tooling must compute them
 * exactly as the app does: first three characters of the name (hyphens and
 * underscores removed), then one letter per remaining character taken from
 * decimal segments of the `hash-it` hash. Keep this in sync with the app.
 */
const getAlphaFromHash = (rootWord, alphaLength) => {
  const hashString = hash(rootWord).toString();
  const segmentLength = hashString.length / alphaLength;

  return [...Array(alphaLength)]
    .map((_, index) => {
      const startIndex = index * segmentLength;
      const endIndex = startIndex + segmentLength;
      const segment = hashString.substring(startIndex, endIndex);
      const segmentValue = parseInt(segment);
      const charCode = 97 + (segmentValue % 26);
      return String.fromCharCode(charCode);
    })
    .join("");
};

export const generateId = (rootWord) => {
  if (!rootWord) return "";
  const ID_LENGTH = 6;

  const firstBlock = rootWord
    .substring(0, 3)
    .replace(/[-_]/g, " ")
    .trim();
  const secondBlock = getAlphaFromHash(rootWord, ID_LENGTH - firstBlock.length);

  return [firstBlock, secondBlock].join("").toUpperCase();
};
