"use client";

import { ErrorPageContent } from "features/error/ErrorPageContent";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return <ErrorPageContent onRetry={reset} />;
}
