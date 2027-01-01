import { type CardData, type DeckData, LINK_KINDS } from "@/components/table/types";
import { getProfile, getProjects, getWork } from "./content";
import { GAMES } from "./games";

const placeholders = (deck: string, label: string, count: number): CardData[] =>
  Array.from({ length: count }, (_, i) => ({
    kind: "placeholder",
    id: `${deck}-${i + 1}`,
    title: `${label} ${i + 1}`,
  }));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2025-05" → "May 2025"
const monthLabel = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;

// Order here is the order decks sit on the table.
export function getDecks(): DeckData[] {
  const profile = getProfile();
  return [
    { id: "about", label: "About", cards: placeholders("about", "About", 3) },
    {
      id: "work",
      label: "Work",
      cards: getWork().map((w) => ({
        kind: "work",
        id: `work-${w.slug}`,
        role: w.role,
        company: w.company,
        dates: `${monthLabel(w.start)} – ${w.end ? monthLabel(w.end) : "Present"}`,
        description: w.description,
        meta: [w.type, w.location].filter(Boolean).join(" · "),
        start: monthLabel(w.start),
        current: !w.end,
        logo: w.logo && { src: w.logo.src, width: w.logo.width, height: w.logo.height },
        logoFill: w.logoFill,
      })),
    },
    {
      id: "projects",
      label: "Projects",
      cards: getProjects().map((p) => ({
        kind: "project",
        id: `project-${p.slug}`,
        title: p.title,
        description: p.description,
        tags: p.tags,
        links: LINK_KINDS.flatMap((kind) => {
          const url = p.links[kind];
          return url ? [{ kind, url }] : [];
        }),
      })),
    },
    {
      id: "contact",
      label: "Contact",
      cards: [
        {
          kind: "contact",
          id: "contact-card",
          name: profile.name,
          headline: profile.headline,
          email: profile.email,
          socials: profile.socials,
        },
      ],
    },
    {
      id: "games",
      label: "Mini Games",
      // Real games first, then "coming soon" cards so the deck never looks thin.
      cards: [
        ...GAMES.map((g): CardData => ({
          kind: "game",
          id: `game-${g.slug}`,
          title: g.title,
          blurb: g.blurb,
          href: `/games/${g.slug}`,
        })),
        ...placeholders("games", "Coming soon", Math.max(0, 3 - GAMES.length)).map((c) => ({ ...c, title: "Coming soon" })),
      ],
    },
  ];
}
