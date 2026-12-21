// What the landing page says. Every line must be true of the product as built.

export const HERO = {
  /** Read together: "Your artists, near you, in your inbox." */
  lines: ["Your artists", "near you", "in your inbox"],
  intro:
    "Concert Radar looks at who you listen to on Spotify, checks every morning for their concerts near your city, and emails you when a new one turns up.",
  access: "Spotify limits this app to invited accounts for now.",
};

export const DEMO = {
  title: "What would be on your list?",
  intro: "Pick a city and how far you would travel.",
  label: "Example shows. The artists and dates are made up.",
};

export const STEPS_TITLE = "Set it up once. After that it's just email.";

export const STEPS = [
  {
    title: "You connect Spotify",
    body: "We read your 50 most-played artists and everyone you follow. We can't change anything in your account.",
  },
  {
    title: "You pick a city and a distance",
    body: "25, 50 or 100 km, or all of Norway, Sweden and Denmark.",
  },
  {
    title: "We check every morning",
    body: "We look through Ticketmaster and Bandsintown. If both list the same show, you see it once.",
  },
  {
    title: "You get an email when there is news",
    body: "All new shows in one email, or one email per show. Nothing new means no email.",
  },
];

export const FAQ_TITLE = "Good to know";

export const FAQ = [
  {
    q: "Does it cost anything?",
    a: "No. It is a personal project, with no ads and nothing to buy.",
  },
  {
    q: "Which countries are covered?",
    a: "Norway, Sweden and Denmark.",
  },
  {
    q: "How fast will I hear about a show?",
    a: "The morning after it appears on Ticketmaster or Bandsintown. We check once a day, so for tickets that sell out in minutes, follow the artist too.",
  },
  {
    q: "What if I don't want to see an artist?",
    a: "Hide them on the Artists page. They stay hidden until you bring them back.",
  },
  {
    q: "What do you store?",
    a: "Your name, email and picture from Spotify, the artists you listen to, your city, and which shows we have told you about. Your Spotify access is stored encrypted. Delete your account in settings and all of it goes.",
  },
  {
    q: "Why only Spotify?",
    a: "It is the one music service we have built for.",
  },
];

export const CLOSING = "Find out before the show, not after.";

export const FOOTER = "Concert Radar is not affiliated with Spotify, Ticketmaster or Bandsintown.";

export type ExampleShow = { artist: string; venue: string; day: string; month: string; km: number };

/** Fictional artists at made-up venues. Distances are from the city's centre. */
export const EXAMPLES: Record<string, ExampleShow[]> = {
  Oslo: [
    { artist: "Vinterhagen", venue: "Kjellerscenen", day: "14", month: "Feb", km: 2 },
    { artist: "Midnight Ferry", venue: "Havnelageret", day: "02", month: "Mar", km: 4 },
    { artist: "Åse & the Tides", venue: "Gamle Bruket", day: "21", month: "Mar", km: 38 },
    { artist: "Paper Wolves", venue: "Fjordhallen", day: "09", month: "Apr", km: 71 },
  ],
  Bergen: [
    { artist: "Regnbyen", venue: "Sjøboden", day: "07", month: "Feb", km: 1 },
    { artist: "Paper Wolves", venue: "Kaihuset", day: "11", month: "Apr", km: 3 },
    { artist: "Longwave Choir", venue: "Verftshallen", day: "25", month: "Apr", km: 46 },
    { artist: "Midnight Ferry", venue: "Øyscenen", day: "16", month: "May", km: 88 },
  ],
  Stockholm: [
    { artist: "Longwave Choir", venue: "Tegelhallen", day: "19", month: "Feb", km: 3 },
    { artist: "Vinterhagen", venue: "Södra Magasinet", day: "28", month: "Feb", km: 5 },
    { artist: "Neon Orchard", venue: "Slottskällaren", day: "13", month: "Mar", km: 42 },
    { artist: "Regnbyen", venue: "Ångkvarnen", day: "04", month: "Apr", km: 67 },
  ],
  Copenhagen: [
    { artist: "Neon Orchard", venue: "Kulkajen", day: "12", month: "Feb", km: 2 },
    { artist: "Vinterhagen", venue: "Sundets Scen", day: "03", month: "Mar", km: 29 },
    { artist: "Åse & the Tides", venue: "Remisen", day: "26", month: "Mar", km: 6 },
    { artist: "Longwave Choir", venue: "Møllesalen", day: "18", month: "Apr", km: 64 },
  ],
};
