export interface ExperienceEntry {
  id: string;
  organization: string;
  role: string;
  period: string;
  summary: string;
}

export interface EducationEntry {
  id: string;
  degree: string;
  period: string;
  institution: string;
}

export const EXPERIENCE_HEADING = "Experience";

export const EXPERIENCE: ExperienceEntry[] = [
  {
    id: "ledgerguard",
    organization: "LedgerGuard",
    role: "Senior Product Engineer · Independent product",
    period: "2026–Present",
    summary:
      "Built the first API on AWS Lambda and API Gateway, then moved to Fastify and Supabase PostgreSQL. The document worker still uses AWS Textract for scanned pages.",
  },
  {
    id: "alwaysgeeky",
    organization: "AlwaysGeeky Games",
    role: "Senior Frontend Engineer",
    period: "2024–2026",
    summary:
      "Maintained the React and TypeScript library used across four product surfaces. Wrote design proposals, paired with engineers adopting changes and shipped marketplace and sign-in flows in Next.js.",
  },
  {
    id: "emplifi",
    organization: "Emplifi",
    role: "Senior Frontend Engineer",
    period: "2022–2023",
    summary:
      "Built React and D3 dashboards, shipped a React app through S3 and CloudFront, and mentored engineers on profiling chart updates in mobile webviews.",
  },
  {
    id: "controltech",
    organization: "ControlTech",
    role: "Frontend Engineer",
    period: "2018–2022",
    summary:
      "Shipped PWAs and dashboards from MVP to production. Worked with backend engineers on API contracts and added browser tests for core workflows.",
  },
  {
    id: "freelance",
    organization: "Independent freelance projects",
    role: "Freelance web developer · Alongside Rayvarz and ControlTech",
    period: "2015–2022",
    summary: "Built web applications with Nuxt.js and Vue.js.",
  },
  {
    id: "rayvarz",
    organization: "Rayvarz Software Engineering Company",
    role: "UI/UX Designer & Frontend Developer",
    period: "2015–2017",
    summary:
      "UI/UX design, information architecture, and Vue.js frontend work for Rayvarz's financial accounting software and company website.",
  },
];

export const MIGMIG_PROJECT = {
  id: "migmig",
  name: "MigMig",
  role: "Independent project",
  context:
    "I built a Next.js app for interview practice that keeps questions and session history in local SQLite.",
  outcome:
    "A Python FastAPI service generates speech locally. Replaying the same question with the same voice and speed reuses the audio.",
} as const;

export const EDUCATION_HEADING = "Education";

export const EDUCATION: EducationEntry[] = [
  {
    id: "masters",
    degree: "Master’s Degree, Computer Information Technology",
    period: "2014–2017",
    institution: "Allameh Tabataba'i University",
  },
  {
    id: "bachelors",
    degree: "Bachelor’s Degree, Engineering/Industrial Management",
    period: "2010–2014",
    institution: "Allameh Tabataba'i University",
  },
];
