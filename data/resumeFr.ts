/**
 * French summary of the resume, for readers in Quebec. A translation of the English page, not a
 * second source: organisations, periods and addresses come from the English data by id, and
 * utils/resumeFr.ts fails the build on an id that no longer exists. Check the wording here
 * against /resume whenever that page changes, then move RESUME_FR_REVIEWED.
 *
 * Typography follows Quebec usage: a no-break space before a colon and inside guillemets, none
 * before a semicolon.
 *
 * Terms: "développeur de logiciels" is the OQLF form. "senior", "front-end" and "full-stack" are
 * kept in English because Montreal job postings use them. "Système de design" is the Quebec
 * government's own name for its design system.
 */

export const RESUME_FR_PATH = "/resume/fr";

export const RESUME_FR_LANG = "fr-CA";

/** The day this translation was last checked against the English resume. */
export const RESUME_FR_REVIEWED = "2026-12-28";

export const RESUME_FR_PAGE_LABEL = "CV · version française";

export const RESUME_FR_META_TITLE = "CV — Ali Pajand · Développeur de logiciels senior";

export const RESUME_FR_META_DESCRIPTION =
  "CV d’Ali Pajand en français\u00a0: développeur de logiciels senior à Montréal, spécialisé en React, TypeScript et Next.js, avec Node.js et PostgreSQL.";

export const RESUME_FR_UPDATED_PREFIX = "Mis à jour le";

export const RESUME_FR_HEADLINE =
  "Développeur de logiciels senior · React, TypeScript, Next.js, Node.js, PostgreSQL · Architecture front-end";

export const RESUME_FR_LOCATION = "Montréal (Québec), Canada";

export const RESUME_FR_NOTE =
  "Version française abrégée. Le CV complet et le reste du site sont en anglais.";

export const RESUME_FR_HEADINGS = {
  summary: "En bref",
  lookingFor: "Ce que je recherche",
  experience: "Expérience récente",
  independent: "Projets indépendants et logiciels libres",
  education: "Formation",
  links: "Liens",
} as const;

export const RESUME_FR_SUMMARY = [
  "Développeur de logiciels senior établi à Montréal, avec plus de neuf ans d’expérience dans la conception et le développement d’applications web mises en production. Je me spécialise dans l’architecture front-end, les systèmes de design, l’accessibilité et l’optimisation des performances avec React, TypeScript et Next.js.",
  "Mon expérience couvre également le développement full-stack\u00a0: conception d’API avec Node.js et Fastify, modélisation de données PostgreSQL et orchestration de traitements en arrière-plan.",
] as const;

export const RESUME_FR_LOOKING_FOR =
  "Postes de développeur de logiciels senior, de développeur full-stack orienté front-end, de développeur front-end senior ou de «\u00a0product engineer\u00a0» au Canada, à Montréal ou en télétravail\u00a0: emplois à temps plein ou mandats contractuels.";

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
    role: "Développeur de logiciels senior · Produit indépendant",
    text: "Conception et développement en solo d’une application SaaS multilocataire d’analyse de contrats\u00a0: architecture, interfaces Next.js, API Node.js/Fastify, modèle de données PostgreSQL et traitements asynchrones avec Redis, BullMQ, Python et AWS Textract. Mise en place d’une validation humaine avant qu’une valeur extraite ne devienne une donnée confirmée.",
    project: "ledgerguard",
  },
  {
    experience: "alwaysgeeky",
    role: "Développeur front-end senior",
    text: "Responsable du système de design React et TypeScript commun à quatre espaces fonctionnels du produit. Propositions d’évolution des API de composants, documentation dans Storybook, accompagnement des équipes dans leurs migrations, mentorat par la programmation en binôme et la revue de code.",
    project: "alwaysgeeky",
  },
  {
    experience: "emplifi",
    role: "Développeur front-end senior",
    text: "Tableaux de bord analytiques avec React, TypeScript et D3.js pour ordinateur de bureau, en mode intégré et dans des vues web mobiles (webviews). Optimisation des performances de rendu, déploiement d’une application React sur Amazon S3 et CloudFront, et accompagnement d’un ou deux développeurs dans le cadre du programme de mentorat d’Emplifi.",
    project: "emplifi",
  },
  {
    experience: "controltech",
    role: "Développeur front-end",
    text: "Applications web progressives (PWA), tableaux de bord et formulaires complexes, du produit minimum viable (MVP) à la production. Définition des contrats d’API avec les développeurs back-end et tests automatisés des parcours critiques avec Jest, React Testing Library, Cypress et Playwright.",
    project: "controltech",
  },
];

export const RESUME_FR_INDEPENDENT =
  "Produits indépendants, dont LedgerGuard et TallyFolio; maintenance d’outils destinés aux développeurs (GitHub Actions et TypeScript); contributions à des projets libres.";

export interface ResumeFrUpstream {
  /** A project in OPEN_SOURCE_UPSTREAM_PROJECTS (data/openSourcePage.ts), by repository. */
  repository: string;
  text: string;
}

/**
 * Work that has been merged. utils/resumeFr.ts adds the featured pull requests and their releases
 * from the snapshot, and fails the build if one is not merged.
 */
export const RESUME_FR_UPSTREAM: readonly ResumeFrUpstream[] = [
  {
    repository: "storybookjs/storybook",
    text: "Correction d’un défaut du générateur Vite\u00a0: les décorateurs, les paramètres et les réglages globaux d’une configuration d’aperçu partagée sont maintenant conservés lorsqu’un projet la réexporte.",
  },
  {
    repository: "tt-a1i/archify",
    text: "Rétablissement de dépendances manquantes entre les paquets d’un même dépôt TypeScript dans les graphes d’architecture, et messages d’erreur plus précis pour corriger les diagrammes de flux de travail.",
  },
];

export const RESUME_FR_PULL_LABEL = "Demande de tirage";
export const resumeFrRelease = (tag: string): string =>
  `intégrée à la version ${tag.replace(/^v/, "")}`;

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
  { label: "Projets libres et demandes de tirage (en anglais)", href: "/open-source", lang: "en" },
  { label: "Formulaire de contact (en anglais)", href: "/#contact", lang: "en" },
] as const;

export const RESUME_FR_ENGLISH_LINK_LABEL = "CV complet en anglais";

/** On the English page, in French: it is for a reader who is looking for that language. */
export const RESUME_FR_LINK_LABEL = "Version française";
