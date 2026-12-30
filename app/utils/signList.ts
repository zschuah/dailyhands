import * as letters from "~/data";

/**
 * `import * as letters` creates an object of key-value pairs
 * (e.g., `letterA: [...]`, `letterB: [...]`)
 *
 * This line combines all the arrays from that object into an array of signs.
 */
export const RAW_LIST = Object.values(letters).flat();

// Kept in the bank for parity, but not playable.
const PROBLEM_IDS = new Set<string>([
  "ATIWNI", // At (Preposition)  — site page empty; placeholder images
]);

// These are excluded from Hard Mode
const EXCLUDED_IDS = new Set([
  "ABLEAA", // Able            Can
  "ACTYZH", // Actress         Actor
  "APPTYX", // Appoint         Appointment
  "ATQENB", // At sign         Asia
  "BELEXR", // Belief          Believe
  "BRAOPG", // Branch (Verb)   Branch (Noun)
  "BUSCRE", // Business        Busy
  "CHAEOL", // Chase (Noun)    Chase (Verb)
  "CINSPH", // Cinema          Movie
  "CLOLBI", // Cloudy          Cloud
  "CONLLO", // Condominium     Condo
  "COUVWM", // Cough Mixture   Cough Syrup
  "CYCQPK", // Cycle (Verb)    Bicycle
  "DEAAAG", // Death           Die
  "ENDSWD", // Endurance       Endure
  "EXPUCX", // Explosion       Explode
  "FASYMI", // Fast (Verb)     Fasting
  "FEEYIE", // Feet            Foot
  "FILGHG", // Film            Movie
  "FREJNP", // Frequently      Daily
  "FREVLG", // Freezing        Freeze
  "FROZGE", // Frozen          Freeze
  "GERRII", // German          Germany (Country)
  "IMMWCA", // Immediately     Immediate
  "INVDQH", // Investment      Invest
  "INTQTC", // IWDP
  "INTBMQ", // IWD
  "LANRCG", // Lantern Festival    Mid-Autumn Festival
  "LAUJXK", // Laughter            Laugh
  "LIGFNL", // Light (Colour)      Clear (Adj)
  "LONHOZ", // Long ago            Ancient
  "LONELY", // Long time ago       Ancient
  "LOSHKE", // Loss (Noun)         Lose (Verb)
  "LOSSTO", // Lost                Lose (Verb)
  "MALZKE", // Malay               Malaysia
  "MARYKE", // Married             Marry
  "MEAXNQ", // Meaning (Noun)      Mean (Verb)
  "MOTBDI", // Motorbike           Motorcycle
  "NANCTW", // Nanny (Job)         Babysitter (Job)
  "ORCTFQ", // Orchard (Singapore) Orchard (Place)
  "PAIDRV", // Painting (Noun)     Paint (Verb)
  "PAIXDV", // Paint (Noun)        Paint (Verb)
  "PARYLI", // Park (Verb)         Park (Noun)
  "PERHUH", // Percentage (Math)   Percent (Math)
  "PERTUX", // Perhaps             Maybe
  "PLAOGJ", // Play (Noun)         Play (Verb)
  "PLAVGF", // Plan (Verb)         Plan (Noun)
  "PLAYCP", // Plant (Verb)        Plant (Noun)
  "PORMBS", // Pork                Pig (Animal)
  "PREXMT", // Present (Verb)      Present (Gift)
  "PROCSM", // Protest (Noun)      Protest (Verb)
  "RACZVL", // Race (Sports)       Race (Verb)
  "REBGVD", // Rebel (Noun)        Rebel (Verb)
  "RESDGR", // Research            Analyse
  "RHIOWF", // Rhino (Animal)      Rhinoceros (Animal)
]);

export const SIGN_LIST = RAW_LIST.filter((sign) => !PROBLEM_IDS.has(sign.id));

export const HARD_MODE_LIST = SIGN_LIST.filter(
  (sign) => !EXCLUDED_IDS.has(sign.id),
  // (sign) => sign.id === "MCDPLE",
);

export const AVAILABLE_LETTERS = Array.from(
  new Set(
    SIGN_LIST.map((sign) => sign.id[0].toLowerCase()).filter((char) =>
      /^[a-z]$/.test(char),
    ),
  ),
).sort();

export const AVAILABLE_TAGS = Array.from(
  new Set(SIGN_LIST.flatMap((sign) => sign.tags).filter(Boolean)),
).sort();
