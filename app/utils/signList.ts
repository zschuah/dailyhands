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
  "ATIWNI", // At (Preposition)
  "THASIF", // That
  "THIGQS", // This
]);

// These are excluded from Hard Mode
const EXCLUDED_IDS = new Set([
  "ABLEAA", // Able            Can
  "ACTYZH", // Actress         Actor
  "APPTYX", // Appoint         Appointment
  "ATQENB", // At sign         Asia
  "BELEXR", // Belief          Believe
  "BUSCRE", // Business        Busy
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
  "PAIDRV", // Painting (Noun)     Paint (Verb)
  "PERHUH", // Percentage (Math)   Percent (Math)
  "PERTUX", // Perhaps             Maybe
  "PORMBS", // Pork                Pig (Animal)
  "RESDGR", // Research            Analyse
  "RHIOWF", // Rhino (Animal)      Rhinoceros (Animal)
  "SALRUI", // Salesgirl (Job)     Saleslady (Job)
  "SCAEGU", // Scare               Scared
  "SHAJEE", // Shall               Will
  "SLEABC", // Sleepy              Sleep
  "SOCKHX", // Social              Society
  "SPESWB", // Speed               Fast (Adj)
  "STOWAQ", // Stocking            Socks
  "SUBJFH", // Subtract (Math)     Minus (Math)
  "SUPXUB", // Support             Sponsor (Verb)
  "SURJKB", // Surgery             Operation
  "TABZPA", // Tablet (Medical)    Pill (Medical)
  "TAKGGL", // Takashimaya (Place) Ngee Ann City (Place)
  "URIVQE", // Urinate             Urine
  "WAGFVF", // Wages               Salary
  "WEDYYE", // Wed                 Wedding
  "YETAMC", // Yet                 Not yet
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
  new Set(
    SIGN_LIST.flatMap((sign) => sign.tags).filter(
      (tag): tag is string => Boolean(tag),
    ),
  ),
).sort();
