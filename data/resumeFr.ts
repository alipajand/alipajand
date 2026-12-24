/**
 * French summary of the resume, for readers in Quebec. A translation of the English page, not a
 * second source: organisations, periods and addresses come from the English data by id, and
 * utils/resumeFr.ts fails the build on an id that no longer exists. Check the wording here
 * against /resume whenever that page changes, then move RESUME_FR_REVIEWED.
 *
 * Typography follows Quebec usage: a no-break space before a colon and inside guillemets, none
 * before a semicolon.
 */

export const RESUME_FR_PATH = "/resume/fr";

export const RESUME_FR_LANG = "fr-CA";

/** The day this translation was last checked against the English resume. */
export const RESUME_FR_REVIEWED = "2026-12-23";

export const RESUME_FR_PAGE_LABEL = "CV · version française";

export const RESUME_FR_META_TITLE = "CV — Ali Pajand · Développeur logiciel senior";

export const RESUME_FR_META_DESCRIPTION =
  "CV d’Ali Pajand en français\u00a0: développeur logiciel senior à Montréal, spécialisé en React, TypeScript et Next.js, avec Node.js et PostgreSQL.";

export const RESUME_FR_UPDATED_PREFIX = "Mis à jour le";

export const RESUME_FR_HEADLINE =
  "Développeur logiciel senior · React, TypeScript, Next.js, Node.js, PostgreSQL · Architecture frontend";

export const RESUME_FR_LOCATION = "Montréal (Québec), Canada";

export const RESUME_FR_NOTE =
  "Version française abrégée. Le CV complet et le reste du site sont en anglais.";

export const RESUME_FR_HEADINGS = {
  summary: "En bref",
  lookingFor: "Ce que je recherche",
  experience: "Expérience récente",
  education: "Formation",
  links: "Liens",
} as const;

export const RESUME_FR_SUMMARY = [
  "Développeur logiciel senior établi à Montréal, avec plus de 9\u00a0ans d’expérience dans la conception d’applications web en production. Spécialisé en React, TypeScript et Next.js, avec une pratique concrète de Node.js, de PostgreSQL et du développement de produits de bout en bout (full-stack).",
  "L’architecture frontend reste mon point fort; je peux aussi suivre une fonctionnalité au-delà du navigateur quand le produit l’exige\u00a0: API Node.js/Fastify, modèle de données PostgreSQL et tâches en arrière-plan.",
] as const;

export const RESUME_FR_LOOKING_FOR =
  "Postes de développeur logiciel senior, de développeur full-stack orienté frontend, de développeur frontend senior ou de «\u00a0product engineer\u00a0» au Canada, à temps plein ou à contrat, à Montréal ou en télétravail.";

/** "2026–Present" in data/experience.ts reads "2026–aujourd’hui" here. */
export const RESUME_FR_PRESENT = { en: "Present", fr: "aujourd’hui" } as const;

export interface ResumeFrRole {
  /** An id in EXPERIENCE (data/experience.ts). */
  experience: string;
  role: string;
  text: string;
  /** A dedicated case study in data/projects.ts, linked when present. */
  project?: string;
}

export const RESUME_FR_ROLES: readonly ResumeFrRole[] = [
  {
    experience: "ledgerguard",
    role: "Produit indépendant",
    text: "Application SaaS multilocataire d’analyse de contrats, conçue et développée seul\u00a0: frontend Next.js, API Node.js/Fastify, PostgreSQL, tâches Redis/BullMQ et service d’extraction en Python, avec une validation humaine avant qu’une valeur extraite ne devienne une donnée confirmée.",
    project: "ledgerguard",
  },
  {
    experience: "alwaysgeeky",
    role: "Développeur frontend senior",
    text: "Responsable du système de design React et TypeScript partagé par quatre surfaces produit; rédaction des documents de conception, accompagnement de l’adoption, mentorat par la programmation en binôme et la revue de code.",
    project: "alwaysgeeky",
  },
  {
    experience: "emplifi",
    role: "Développeur frontend senior",
    text: "Tableaux de bord analytiques en React, TypeScript et D3.js pour ordinateur de bureau, en mode intégré et dans des webviews mobiles; réduction du coût de rendu dans les webviews mobiles; mentorat d’un ou deux développeurs.",
    project: "emplifi",
  },
  {
    experience: "controltech",
    role: "Développeur frontend",
    text: "PWA, tableaux de bord et interfaces à flux de travail complexes, du MVP à la production, couverts par des tests Jest, React Testing Library, Cypress et Playwright.",
    project: "controltech",
  },
];

export const RESUME_FR_CASE_STUDY_LABEL = "Étude de cas (en anglais)";

export interface ResumeFrDegree {
  /** An id in EDUCATION (data/experience.ts). */
  education: string;
  degree: string;
  institution: string;
}

export const RESUME_FR_EDUCATION: readonly ResumeFrDegree[] = [
  {
    education: "masters",
    degree: "Maîtrise en technologies de l’information",
    institution: "Université Allameh Tabataba’i",
  },
  {
    education: "bachelors",
    degree: "Baccalauréat en génie et gestion industrielle",
    institution: "Université Allameh Tabataba’i",
  },
];

/** Labels for LINKS (data/links.ts), by its English label. */
export const RESUME_FR_PROFILE_LABELS: Readonly<Record<string, string>> = {
  "Book a call": "Prendre rendez-vous",
  LinkedIn: "LinkedIn",
  GitHub: "GitHub",
};

export const RESUME_FR_PAGE_LINKS = [
  { label: "CV complet (en anglais)", href: "/resume", lang: "en" },
  { label: "Études de cas (en anglais)", href: "/portfolio", lang: "en" },
  { label: "Formulaire de contact (en anglais)", href: "/#contact", lang: "en" },
] as const;

export const RESUME_FR_ENGLISH_LINK_LABEL = "CV complet en anglais";

/** On the English page, in French: it is for a reader who is looking for that language. */
export const RESUME_FR_LINK_LABEL = "Version française";
