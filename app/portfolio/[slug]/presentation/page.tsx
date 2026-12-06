import { notFound } from "next/navigation";

import { PresentationContent } from "features/portfolio/presentation/PresentationContent";
import { presentationMetaTitle } from "data/projectsUi";
import { buildPortfolioCaseStudyMetadata } from "utils/metadata";
import { getDedicatedCaseStudySlugs, getProjectBySlug } from "utils/projects";
import type { Metadata } from "next";

export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getDedicatedCaseStudySlugs().map((slug) => ({ slug }));
}

/** A second view of the case study, so it points search engines at the case study instead. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project || !project.hasDedicatedCaseStudy) return { title: "Not found" };
  return {
    ...buildPortfolioCaseStudyMetadata(project),
    title: { absolute: presentationMetaTitle(project.name) },
    robots: { index: false, follow: true },
  };
}

export default async function PortfolioPresentationPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project || !project.hasDedicatedCaseStudy) notFound();
  return <PresentationContent project={project} />;
}
