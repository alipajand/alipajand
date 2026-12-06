import styles from "features/resume/Resume.module.css";
import { ResumeIntro } from "features/resume/ResumeIntro";
import {
  ResumeAchievements,
  ResumeCompetencies,
  ResumeContact,
  ResumeEducation,
  ResumeExperience,
  ResumeIndependentProjects,
  ResumeOpenSource,
  ResumeSpecialization,
  ResumeSummary,
  ResumeWalkthroughs,
} from "features/resume/ResumeSections";
import type { Resume } from "utils/resume";

interface ResumePageContentProps {
  resume: Resume;
  pdfSize: string | null;
}

export const ResumePageContent = ({ resume, pdfSize }: ResumePageContentProps) => (
  <main id="main-content" tabIndex={-1} className={styles.page} data-print-document="">
    <ResumeIntro resume={resume} pdfSize={pdfSize} />
    <ResumeSummary resume={resume} />
    <ResumeSpecialization resume={resume} />
    <ResumeCompetencies resume={resume} />
    <ResumeExperience resume={resume} />
    <ResumeAchievements resume={resume} />
    <ResumeIndependentProjects resume={resume} />
    <ResumeOpenSource resume={resume} />
    <ResumeEducation resume={resume} />
    <ResumeWalkthroughs resume={resume} />
    <ResumeContact />
  </main>
);
