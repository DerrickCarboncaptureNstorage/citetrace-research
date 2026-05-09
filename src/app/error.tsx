"use client";

import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="min-h-screen bg-paper px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardBody>
            <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              The workspace could not load. No research content has been generated or submitted.
            </p>
            <Button type="button" className="mt-5" onClick={reset}>Try again</Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
