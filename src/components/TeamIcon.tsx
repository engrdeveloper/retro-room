import type { TeamType } from "@shared/teams";
import { BedDouble, Code2, HardHat, HeartPulse, Scissors, Store, Users, UtensilsCrossed, Warehouse, type LucideIcon } from "lucide-react";

const ICONS: Record<TeamType, LucideIcon> = {
  software: Code2,
  restaurant: UtensilsCrossed,
  retail: Store,
  clinic: HeartPulse,
  hotel: BedDouble,
  warehouse: Warehouse,
  salon: Scissors,
  construction: HardHat,
  other: Users,
};

export function TeamIcon({ type }: { type: TeamType }) {
  const Icon = ICONS[type];
  return <Icon aria-hidden="true" size={18} strokeWidth={1.75} />;
}
