export const TEMPLATES = {
  classic: ["Wins", "Pain points", "What I learned", "Shout-outs"],
  startStopContinue: ["Start", "Stop", "Continue"],
  madSadGlad: ["Mad", "Sad", "Glad"],
  fourLs: ["Liked", "Learned", "Lacked", "Longed for"],
} as const;

export type TemplateId = keyof typeof TEMPLATES;

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && value in TEMPLATES;
}
