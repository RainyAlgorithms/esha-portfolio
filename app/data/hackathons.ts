/** Edit these entries as you gather your final hackathon details. */
export type Hackathon = {
  title: string;
  summary: string;
  technologies: string[];
  award?: string;
  details?: string;
  github?: string;
  demo?: string;
};

export const hackathons: Hackathon[] = [
  {
    title: "Airbus Company-Wide Hackathon",
    award: "1st place",
    summary: "Built a Gemini-powered prototype to automate internal tasks.",
    technologies: ["Gemini"],
    // Add specific contributions, measurable results, screenshots and links when ready.
  },
];
