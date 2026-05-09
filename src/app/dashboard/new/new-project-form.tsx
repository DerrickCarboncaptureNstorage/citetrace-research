"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { journalProfiles } from "@/modules/journals/profiles";
import { createProjectAction } from "@/modules/persistence/actions";
import { newProjectSchema, type NewProjectInput } from "@/modules/projects/schemas";

const inputClass = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100";
const labelClass = "text-sm font-medium text-ink";

export function NewProjectForm() {
  const [created, setCreated] = useState<NewProjectInput | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<NewProjectInput>({
    resolver: zodResolver(newProjectSchema),
    defaultValues: {
      uploadedSourceAvailability: "No",
      dataAvailability: "No",
      articleType: "Research article"
    }
  });

  return (
    <Card>
      <CardBody>
        <Notice title="Author-owned project shell" tone="safety" className="mb-6">
          CiteTrace will not generate sources or research claims here. Use this form to define the manuscript workspace that authors will later verify.
        </Notice>
        {created ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5" /> Project captured in local MVP state</div>
            <p className="mt-2">Supabase persistence is prepared in the schema and service structure, but this MVP form does not write to a database yet.</p>
          </div>
        ) : null}
        {message ? (
          <div className="mb-6 rounded-md border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-950">
            {message}
          </div>
        ) : null}
        <form
          className="grid gap-5"
          onSubmit={handleSubmit((values) => {
            setCreated(values);
            startTransition(async () => {
              const result = await createProjectAction(values);
              setMessage(result.message);
              if (result.ok && result.data) {
                router.push(`/projects/${result.data.id}`);
              }
            });
          })}
        >
          <Field label="Manuscript title" error={errors.title?.message}>
            <input className={inputClass} {...register("title")} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Research field" error={errors.researchField?.message}>
              <select className={inputClass} {...register("researchField")}>
                <option value="">Select</option>
                <option>CCUS and geoscience</option>
                <option>Environmental science</option>
                <option>Energy transition</option>
                <option>Geoscience</option>
              </select>
            </Field>
            <Field label="Article type" error={errors.articleType?.message}>
              <select className={inputClass} {...register("articleType")}>
                <option>Research article</option>
                <option>Review article</option>
                <option>Short communication</option>
                <option>Technical note</option>
              </select>
            </Field>
          </div>
          <Field label="Target journal" error={errors.targetJournal?.message}>
            <select className={inputClass} {...register("targetJournal")}>
              {journalProfiles.map((profile) => <option key={profile.id}>{profile.name}</option>)}
            </select>
          </Field>
          <Field label="Manuscript objective" error={errors.objective?.message}>
            <textarea className={inputClass} rows={4} {...register("objective")} />
          </Field>
          <Field label="Keywords" error={errors.keywords?.message}>
            <input className={inputClass} placeholder="CCUS, monitoring, mineral trapping" {...register("keywords")} />
          </Field>
          <Field label="Author notes" error={errors.authorNotes?.message}>
            <textarea className={inputClass} rows={4} {...register("authorNotes")} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Uploaded source availability" error={errors.uploadedSourceAvailability?.message}>
              <select className={inputClass} {...register("uploadedSourceAvailability")}>
                <option>Yes</option>
                <option>No</option>
              </select>
            </Field>
            <Field label="Data availability" error={errors.dataAvailability?.message}>
              <select className={inputClass} {...register("dataAvailability")}>
                <option>Yes</option>
                <option>No</option>
              </select>
            </Field>
          </div>
          <Button type="submit" className="w-full sm:w-fit" disabled={isPending}>
            {isPending ? "Creating..." : "Create project"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className={labelClass}>
      {label}
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-700">{error}</span> : null}
    </label>
  );
}
