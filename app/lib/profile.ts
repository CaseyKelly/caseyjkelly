/**
 * The facts about Casey that the site states in more than one place. Page
 * wording that mentions them (titles, descriptions, Home's paragraph) stays in
 * each page. Plain data with no imports, so the build can load it under Node.
 */
export const profile = {
  name: "Casey Kelly-Ajbani",
  // so searches for the name Casey worked under before still find the site
  formerName: "Casey Kelly",
  jobTitle: "Senior Software Engineer",
  location: { city: "Denver", region: "CO", country: "US" },
  email: "casey.kelly819@gmail.com",
  // pages pick which accounts to show; search engines are told about all of
  // them (see personJsonLd in seo.ts)
  accounts: {
    github: {
      name: "GitHub",
      url: "https://github.com/CaseyKelly",
      handle: "CaseyKelly",
    },
    linkedin: {
      name: "LinkedIn",
      url: "https://www.linkedin.com/in/caseyjkelly",
      handle: "caseyjkelly",
    },
    x: {
      name: "X",
      url: "https://x.com/Caseyk819",
      handle: "Caseyk819",
    },
  },
} as const;
