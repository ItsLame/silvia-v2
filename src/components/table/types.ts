export type DeckId = "about" | "work" | "projects" | "contact" | "games";

// A project's links, in the order its tabs show them: what there is to see first, code last.
export const LINK_KINDS = ["demo", "video", "design", "paper", "repo"] as const;
export type ProjectLink = { kind: (typeof LINK_KINDS)[number]; url: string };

export type CardData =
  | { kind: "placeholder"; id: string; title: string }
  | { kind: "project"; id: string; title: string; description: string; tags: string[]; links: ProjectLink[] }
  | {
      kind: "work";
      id: string;
      role: string;
      company: string;
      description: string;
      // "Jun 2024" and "May 2025" (or "Present"): printed on the trail, not on the card.
      start: string;
      end: string;
      current: boolean;
      logo?: { src: string; width: number; height: number };
      logoFill: boolean; // the logo is drawn to the edge of the marker, without added margin
    }
  | { kind: "game"; id: string; title: string; blurb: string; href: string }
  | {
      kind: "contact";
      id: string;
      name: string;
      headline: string;
      email?: string;
      socials: { label: string; url: string }[];
    };

export type DeckData = { id: DeckId; label: string; cards: CardData[] };
