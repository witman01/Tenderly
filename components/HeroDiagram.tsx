import { HERO_VARIANTS } from "./heroes/variants";
import { HeroCaption } from "./HeroCaption";
import { HeroDots } from "./heroes/HeroDots";

// Change this letter to switch the homepage hero (see /heroes for all options).
export const HERO_CHOICE = "H";

export function HeroDiagram({ variant = HERO_CHOICE, caption = true }: { variant?: string; caption?: boolean }) {
  const v = HERO_VARIANTS.find((h) => h.id === variant) ?? HERO_VARIANTS[0];
  return (
    <div>
      {v.id === "G" ? <HeroDots bleed /> : <v.Comp />}
      {/* the chat already shows the sentence, so H needs no caption */}
      {caption && v.id !== "H" && <HeroCaption />}
    </div>
  );
}
