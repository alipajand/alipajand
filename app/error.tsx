"use client";

import { lazy, Suspense } from "react";

import { ERROR_TITLE } from "data/errorPage";

// Next ships the error boundary with every route, so the page itself loads only when needed.
const ErrorPageContent = lazy(() =>
  import("features/error/ErrorPageContent").then((module) => ({
    default: module.ErrorPageContent,
  }))
);

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1}>
          <h1>{ERROR_TITLE}</h1>
        </main>
      }
    >
      <ErrorPageContent onRetry={reset} />
    </Suspense>
  );
}
