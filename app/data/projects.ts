/** Add your real projects here. No backend is required to display them. */
export type PortfolioProject = {
  title: string;
  summary: string;
  technologies: string[];
  github?: string;
  demo?: string;
  details?: string;
};

export const projects: PortfolioProject[] = [
  // Example structure (replace with YOUR real work; do not leave invented claims):
  // {
  //   title: "My project title",
  //   summary: "What problem I solved and what I built.",
  //   technologies: ["TypeScript", "React"],
  //   github: "https://github.com/RainyAlgorithms/repository-name",
  //   demo: "https://example.com",
  // },
];
