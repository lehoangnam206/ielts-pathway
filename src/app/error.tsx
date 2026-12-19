"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const looksLikeDb = /prisma|database|no such table|P20\d\d|ECONNREFUSED/i.test(error.message);

  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-3 py-12 text-center">
      <AlertTriangle className="h-10 w-10 text-warning" />
      <h1 className="text-xl font-bold">Something went wrong · Đã có lỗi xảy ra</h1>
      <p className="max-w-lg text-sm text-muted">
        {looksLikeDb ? (
          <>
            The database is not ready. Run <code className="rounded bg-slate-100 px-1">npx prisma db push</code> and{" "}
            <code className="rounded bg-slate-100 px-1">npx prisma db seed</code>, then reload.
          </>
        ) : (
          "An unexpected error occurred. Please try again."
        )}
      </p>
      <Button onClick={reset}>
        <RotateCcw /> Try again
      </Button>
    </div>
  );
}
