import { motion } from "motion/react";
import Image from "next/image";
import type { ReactNode } from "react";
import type { CardData } from "./types";

/**
 * The Work deck, dealt as a timeline: a line down the felt, newest role first, with the
 * company's logo as the marker for each card. From `sm` the line runs down the middle
 * and cards alternate sides, each starting partway down the one before it; on phones it
 * runs down the left with the cards in one column.
 */
export function WorkTrail({
  cards,
  landsAt,
  renderCard,
}: {
  cards: CardData[];
  /** Seconds until card `i` lands; its marker appears then. */
  landsAt: (i: number) => number;
  renderCard: (card: CardData, i: number) => ReactNode;
}) {
  return (
    <ol className="flex flex-col gap-5 sm:gap-0">
      {cards.map((card, i) => {
        if (card.kind !== "work") return null;
        const right = i % 2 === 1;
        const last = i === cards.length - 1;
        return (
          <li
            key={card.id}
            // Cards are 330px tall from `sm`; -130px puts the next one 200px further down.
            className={`relative grid grid-cols-[72px_auto] gap-x-3 sm:grid-cols-[236px_112px_236px] sm:gap-x-0 md:grid-cols-[236px_168px_236px] ${
              i > 0 ? "sm:-mt-[130px]" : ""
            }`}
          >
            <div className="relative col-start-1 row-start-1 flex flex-col items-center pt-6 sm:col-start-2 sm:pt-10">
              {/* This marker to the next one: 100% + gap on phones, 200px from `sm`. */}
              {!last && (
                <motion.span
                  aria-hidden
                  className="absolute left-1/2 top-12 -ml-px h-[calc(100%+20px)] w-0.5 origin-top bg-ivory/25 sm:top-[68px] sm:h-[200px]"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: landsAt(i), duration: 0.35, ease: "easeOut" }}
                />
              )}
              {/* Branch from the line to the card. */}
              <motion.span
                aria-hidden
                className={`absolute left-1/2 top-12 -mt-px h-0.5 w-[calc(50%+12px)] origin-left bg-ivory/25 sm:top-[68px] sm:w-1/2 ${
                  right ? "" : "sm:left-0 sm:origin-right"
                }`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: landsAt(i), duration: 0.2 }}
              />
              <motion.span
                className={`relative grid size-12 place-items-center rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,.4)] ring-2 sm:size-14 ${
                  card.current ? "ring-highlight" : "ring-ivory/40"
                }`}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: landsAt(i), type: "spring", stiffness: 380, damping: 22 }}
              >
                {card.logo ? (
                  // The company's name is on the card, so the logo is decoration here.
                  <Image
                    {...card.logo}
                    alt=""
                    className={card.logoFill ? "size-full rounded-full object-cover" : "size-8 object-contain sm:size-9"}
                  />
                ) : (
                  <span className="font-display text-2xl text-ink" aria-hidden>
                    {card.company[0]}
                  </span>
                )}
              </motion.span>
              {/* When: the card itself doesn't say. On a felt-coloured patch so the line
                  doesn't run through the text. */}
              <motion.span
                className="relative mt-2 whitespace-nowrap rounded bg-felt px-1 text-center sm:px-1.5 py-0.5 font-mono text-[11px] text-ivory/75 sm:text-xs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: landsAt(i) + 0.1, duration: 0.25 }}
              >
                {card.start} –<br />
                {card.end}
              </motion.span>
            </div>
            <div className={`col-start-2 row-start-1 ${right ? "sm:col-start-3" : "sm:col-start-1"}`}>
              {renderCard(card, i)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
