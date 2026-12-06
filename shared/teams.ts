import type { PeriodKind } from "./types.ts";

export const TEAM_TYPES = [
  "software",
  "restaurant",
  "retail",
  "clinic",
  "hotel",
  "warehouse",
  "salon",
  "construction",
  "other",
] as const;

export type TeamType = (typeof TEAM_TYPES)[number];

export type TeamColumn = { title: string; placeholder: string };

export type TeamPeriodOption = { kind: PeriodKind; label: string; hint: string };

export type TeamPreset = {
  id: TeamType;
  label: string;
  plural: string;
  columns: TeamColumn[];
  periods: TeamPeriodOption[];
  anonymousDefault: boolean;
  briefAudience: string;
  milestoneExamples: string[];
  /** Industry wording passed to mock and live writers. */
  voice: string;
  problem: string;
  how: string;
};

const custom: TeamPeriodOption = { kind: "custom", label: "Custom", hint: "Pick the dates" };
const servicePeriods: TeamPeriodOption[] = [
  { kind: "shift", label: "Last shift", hint: "One working day" },
  { kind: "week", label: "This week", hint: "7 days" },
  { kind: "month", label: "This month", hint: "Trailing month" },
  { kind: "season", label: "This season", hint: "The season so far" },
  { kind: "year", label: "Full year", hint: "This calendar year" },
  custom,
];

export const TEAM_PRESETS: Record<TeamType, TeamPreset> = {
  software: {
    id: "software",
    label: "Software team",
    plural: "dev teams",
    anonymousDefault: false,
    briefAudience: "Leadership",
    voice: "a software team talking about the sprint, the product, and the people who ship it",
    milestoneExamples: ["Shipped the billing rewrite", "October outage"],
    problem: "The work that mattered is buried in tickets, and the actions that need a director never leave the retro.",
    how: "A sprint, a quarter, or the year. Columns for wins, pain, lessons, and shout-outs. Anonymous when someone needs to say the quiet part.",
    periods: [
      { kind: "sprint", label: "Last sprint", hint: "2 weeks" },
      { kind: "month", label: "1 month", hint: "Trailing month" },
      { kind: "quarter", label: "3 months", hint: "A quarter" },
      { kind: "year", label: "Full year", hint: "This calendar year" },
      custom,
    ],
    columns: [
      { title: "Wins", placeholder: "What shipped, and who felt it?" },
      { title: "Pain points", placeholder: "What slowed the team down?" },
      { title: "What I learned", placeholder: "What would you do differently?" },
      { title: "Shout-outs", placeholder: "Who made the work easier?" },
    ],
  },
  restaurant: {
    id: "restaurant",
    label: "Restaurant / café",
    plural: "cafés and restaurants",
    anonymousDefault: true,
    briefAudience: "Owner",
    voice: "a restaurant team talking about the shift, the guests, and the service",
    milestoneExamples: ["Patio opened", "Saturday brunch sell-out"],
    problem: "The pass is loud, the feedback is personal, and the things only the owner can change never get written down.",
    how: "After a shift, a week, or a season. Notes on what went well, what slowed service, and what guests actually said. Anonymous by default, with a poster by the pass.",
    periods: servicePeriods,
    columns: [
      { title: "What went well on shift", placeholder: "A smooth section, a dish that sang, a save at the pass" },
      { title: "What slowed service", placeholder: "A station, a ticket time, a missing prep" },
      { title: "What guests said", placeholder: "Praise or a complaint, in their words" },
      { title: "Shout-outs", placeholder: "Who covered a section or calmed a table?" },
    ],
  },
  retail: {
    id: "retail",
    label: "Shop / retail",
    plural: "shops",
    anonymousDefault: true,
    briefAudience: "Head office",
    voice: "a shop team talking about the floor, the customers, and the stock",
    milestoneExamples: ["Summer sale weekend", "New till went live"],
    problem: "Floor staff see what customers hate, and head office sees a spreadsheet.",
    how: "A week or a month on the floor. Wins, what slowed the shop, and what customers said. Anonymous so a weekend hire can be honest.",
    periods: servicePeriods,
    columns: [
      { title: "Wins on the floor", placeholder: "A recovery, a full wall, a regular who came back" },
      { title: "What slowed us down", placeholder: "A queue, a delivery, a policy that fought the sale" },
      { title: "What customers said", placeholder: "In their words, not the survey score" },
      { title: "Shout-outs", placeholder: "Who stayed late or taught a new starter?" },
    ],
  },
  clinic: {
    id: "clinic",
    label: "Clinic / healthcare",
    plural: "clinics",
    anonymousDefault: true,
    briefAudience: "Clinic management",
    voice: "a clinic team talking about patients, safety, and the day on the floor",
    milestoneExamples: ["New triage desk", "Flu clinic Saturday"],
    problem: "Safety notes stay in someone's head because saying them out loud feels risky.",
    how: "A week or a month. What went well, how patients experienced the visit, and safety concerns. Anonymous by default. Nothing here is a patient record.",
    periods: servicePeriods,
    columns: [
      { title: "What went well", placeholder: "A calm clinic, a handover that worked" },
      { title: "Patient experience", placeholder: "Waiting, explanations, dignity" },
      { title: "Safety concerns", placeholder: "A near miss or a process that is one bad day from failing" },
      { title: "Shout-outs", placeholder: "Who made the floor safer?" },
    ],
  },
  hotel: {
    id: "hotel",
    label: "Hotel / hospitality",
    plural: "hotels",
    anonymousDefault: true,
    briefAudience: "General manager",
    voice: "a hotel team talking about guests, the stay, and the handover between shifts",
    milestoneExamples: ["Wedding weekend", "New check-in desk"],
    problem: "Front desk, housekeeping, and night audit rarely sit in the same room, so the stay feels fine to one team and broken to the guest.",
    how: "A shift, a week, or the season. Notes from every department. Anonymous when the night shift needs to say what the morning meeting will not.",
    periods: servicePeriods,
    columns: [
      { title: "What went well for guests", placeholder: "A stay that felt looked-after" },
      { title: "What broke the stay", placeholder: "A room, a wait, a handover" },
      { title: "What guests told us", placeholder: "At the desk, not only on the review site" },
      { title: "Shout-outs", placeholder: "Who saved a turn-down or a late arrival?" },
    ],
  },
  warehouse: {
    id: "warehouse",
    label: "Warehouse / logistics",
    plural: "warehouses",
    anonymousDefault: true,
    briefAudience: "Site manager",
    voice: "a warehouse team talking about the floor, the pick, and safety",
    milestoneExamples: ["Peak week", "New cage layout"],
    problem: "The people who walk the aisles know where the near misses are. The report upstairs does not.",
    how: "After a shift or a peak week. What moved well, what slowed the pick, and what felt unsafe. Anonymous by default.",
    periods: servicePeriods,
    columns: [
      { title: "What moved well", placeholder: "A clean pick, a truck that left on time" },
      { title: "What slowed the floor", placeholder: "A choke point, a label, a missing pallet" },
      { title: "Safety on shift", placeholder: "A near miss or a corner everyone rushes" },
      { title: "Shout-outs", placeholder: "Who kept the aisle clear or trained a new starter?" },
    ],
  },
  salon: {
    id: "salon",
    label: "Salon / beauty",
    plural: "salons",
    anonymousDefault: true,
    briefAudience: "Owner",
    voice: "a salon team talking about clients, the chair, and the book",
    milestoneExamples: ["Wedding week", "New colour bar"],
    problem: "The book looks full, and the chairs still feel rushed. Clients say it softly, if at all.",
    how: "A week or a month. What felt good in the chair, what ran late, and what clients said on the way out. Anonymous when it is about the rota, not a person.",
    periods: servicePeriods,
    columns: [
      { title: "What felt good in the chair", placeholder: "A colour, a consultation, a calm hour" },
      { title: "What ran late", placeholder: "A gap in the book, a product, a handover" },
      { title: "What clients said", placeholder: "At the desk, in their words" },
      { title: "Shout-outs", placeholder: "Who covered a column or helped a junior?" },
    ],
  },
  construction: {
    id: "construction",
    label: "Construction crew",
    plural: "crews",
    anonymousDefault: true,
    briefAudience: "Site manager",
    voice: "a construction crew talking about the site, the programme, and safety",
    milestoneExamples: ["Roof on", "First fix signed off"],
    problem: "Toolbox talks move on. The thing that will hurt someone next week does not get a name.",
    how: "The end of a week on site. What went to plan, what blocked the programme, and what was unsafe. Anonymous by default, with a poster in the cabin.",
    periods: [
      { kind: "week", label: "This week", hint: "7 days" },
      { kind: "month", label: "This month", hint: "Trailing month" },
      { kind: "season", label: "This season", hint: "The season so far" },
      { kind: "year", label: "Full year", hint: "This calendar year" },
      custom,
    ],
    columns: [
      { title: "What went to plan", placeholder: "A trade that landed, a delivery that was there" },
      { title: "What blocked the programme", placeholder: "A wait, a drawing, a missing material" },
      { title: "Safety on site", placeholder: "A near miss or a shortcut people are taking" },
      { title: "Shout-outs", placeholder: "Who made the site safer or unblocked a trade?" },
    ],
  },
  other: {
    id: "other",
    label: "Other",
    plural: "teams",
    anonymousDefault: false,
    briefAudience: "Leadership",
    voice: "a team talking about the work, the people, and what they can change",
    milestoneExamples: ["A launch", "A hard week"],
    problem: "The retrospective format was built for software, and everyone else was left to improvise.",
    how: "Pick the period that matches the work. Rename the columns. Post anonymously when the note is about the system, not a person.",
    periods: [
      { kind: "week", label: "This week", hint: "7 days" },
      { kind: "month", label: "This month", hint: "Trailing month" },
      { kind: "quarter", label: "3 months", hint: "A quarter" },
      { kind: "year", label: "Full year", hint: "This calendar year" },
      custom,
    ],
    columns: [
      { title: "What went well", placeholder: "Name the work that felt worth it" },
      { title: "What got in the way", placeholder: "A wait, a rule, a missing decision" },
      { title: "What we heard", placeholder: "From customers, patients, guests, or each other" },
      { title: "Shout-outs", placeholder: "Who made the period easier?" },
    ],
  },
};

export function isTeamType(value: unknown): value is TeamType {
  return typeof value === "string" && (TEAM_TYPES as readonly string[]).includes(value);
}

export function teamPreset(value: unknown): TeamPreset {
  return isTeamType(value) ? TEAM_PRESETS[value] : TEAM_PRESETS.software;
}

export const DEMO_ROOMS: Record<Exclude<TeamType, "other">, { name: string; join: string; story: string; brief: string }> = {
  software: { name: "Harbor & Co.", join: "demo-join-harbor2026", story: "demo-story-harbor2026", brief: "demo-brief-harbor2026" },
  restaurant: { name: "North & Rye", join: "demo-join-northrye", story: "demo-story-northrye", brief: "demo-brief-northrye" },
  retail: { name: "Lumen General", join: "demo-join-lumen", story: "demo-story-lumen", brief: "demo-brief-lumen" },
  clinic: { name: "Willow Family Clinic", join: "demo-join-willow", story: "demo-story-willow", brief: "demo-brief-willow" },
  hotel: { name: "The Marlowe House", join: "demo-join-marlowe", story: "demo-story-marlowe", brief: "demo-brief-marlowe" },
  warehouse: { name: "Redline Fulfilment", join: "demo-join-redline", story: "demo-story-redline", brief: "demo-brief-redline" },
  salon: { name: "Atelier North", join: "demo-join-atelier", story: "demo-story-atelier", brief: "demo-brief-atelier" },
  construction: { name: "Field & Pine", join: "demo-join-fieldpine", story: "demo-story-fieldpine", brief: "demo-brief-fieldpine" },
};
