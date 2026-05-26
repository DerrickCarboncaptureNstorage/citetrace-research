"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { researchCategoryProfiles } from "@/modules/categories/profiles";
import { journalProfiles } from "@/modules/journals/profiles";
import type { JournalMetadataRecord } from "@/modules/core/types";
import { createProjectAction } from "@/modules/persistence/actions";
import { newProjectSchema, type NewProjectInput } from "@/modules/projects/schemas";

const inputClass = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-mineral focus:ring-2 focus:ring-cyan-100";
const labelClass = "text-sm font-medium text-ink";

export function NewProjectForm({ journalRecords, journalNotice }: { journalRecords: JournalMetadataRecord[]; journalNotice?: string }) {
  const firstJournal = journalRecords[0];
  const [created, setCreated] = useState<NewProjectInput | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState(firstJournal?.id ?? journalProfiles[2].id);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<NewProjectInput>({
    resolver: zodResolver(newProjectSchema),
    defaultValues: {
      uploadedSourceAvailability: "No",
      dataAvailability: "No",
      articleType: "Research article",
      researchCategory: researchCategoryProfiles[0].name,
      targetJournal: firstJournal?.name ?? journalProfiles[2].name,
      selectedJournalId: firstJournal?.id ?? ""
    }
  });
  const selectedJournalId = watch("selectedJournalId");
  const selectedJournal = journalRecords.find((record) => record.id === selectedJournalId);

  return (
    <Card>
      <CardBody>
        <div className="mb-6 rounded-lg border border-cyan-200 bg-cyan-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Badge tone="info">Free Manuscript Risk Check setup</Badge>
              <h2 className="mt-2 text-xl font-semibold text-ink">Create the assurance workspace</h2>
              <p className="mt-1 text-sm leading-6 text-slate-700">
                ScholaSeal starts with project context only. It will not invent sources, citations, manuscript claims, or journal rules.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral"><ShieldCheck className="h-3.5 w-3.5" /> Author verified</Badge>
              <Badge tone="neutral"><FileCheck2 className="h-3.5 w-3.5" /> Claim Audit ready</Badge>
            </div>
          </div>
        </div>
        <Notice title="Author-owned project shell" tone="safety" className="mb-6">
          ScholaSeal will not generate sources or research claims here. Use this form to define the manuscript workspace that authors will later verify.
        </Notice>
        <Notice title="Journal rules require author confirmation" tone="warning" className="mb-6">
          Journal rules require author confirmation against the current journal guide before submission.
        </Notice>
        {journalNotice ? (
          <Notice title="Journal database fallback" tone="info" className="mb-6">
            {journalNotice}
          </Notice>
        ) : null}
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
            <input className={inputClass} placeholder="Use the working manuscript title or a clear project title" {...register("title")} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Research Category" error={errors.researchCategory?.message}>
              <select className={inputClass} {...register("researchCategory")}>
                <option value="">Select</option>
                {researchCategoryProfiles.map((profile) => <option key={profile.id}>{profile.name}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">
                Specialist discipline packs can be expanded later; MVP checks use generic category-level guidance only.
              </span>
            </Field>
            <Field label="Article type" error={errors.articleType?.message}>
              <select className={inputClass} {...register("articleType")}>
                <option>Research article</option>
                <option>Review article</option>
                <option>Systematic review</option>
                <option>Scoping review</option>
                <option>Narrative review</option>
                <option>Theoretical / conceptual paper</option>
                <option>Case study</option>
                <option>Medical / clinical case report</option>
                <option>Short communication</option>
                <option>Technical note</option>
                <option>Engineering design paper</option>
                <option>Policy paper / position paper</option>
                <option>Humanities / social science paper</option>
                <option>Conference paper</option>
                <option>Thesis/dissertation-style manuscript</option>
              </select>
            </Field>
          </div>
          <Field label="Target journal" error={errors.targetJournal?.message}>
            <select
              className={inputClass}
              value={selectedOption}
              onChange={(event) => {
                const value = event.target.value;
                setSelectedOption(value);
                if (value === "manual") {
                  setValue("selectedJournalId", "");
                  setValue("targetJournal", "");
                  return;
                }
                const record = journalRecords.find((item) => item.id === value);
                const profile = journalProfiles.find((item) => item.id === value);
                setValue("selectedJournalId", record?.id ?? "");
                setValue("targetJournal", record?.name ?? profile?.name ?? "");
                setValue("manualTargetJournal", "");
              }}
            >
              {journalRecords.map((record) => <option key={record.id} value={record.id}>{record.publisherName} - {record.name}</option>)}
              {journalProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              <option value="manual">Manual journal entry</option>
            </select>
            <input type="hidden" {...register("selectedJournalId")} />
            <input type="hidden" {...register("targetJournal")} />
            {selectedJournal ? (
              <span className="mt-2 block text-xs font-normal leading-5 text-amber-700">
                {selectedJournal.verificationStatus}; last checked {selectedJournal.lastVerifiedDate}. Needs author confirmation before submission.
              </span>
            ) : null}
          </Field>
          {selectedOption === "manual" ? (
            <Field label="Manual target journal" error={errors.manualTargetJournal?.message}>
              <input
                className={inputClass}
                placeholder="Enter journal name manually"
                {...register("manualTargetJournal", {
                  onChange: (event) => setValue("targetJournal", event.target.value)
                })}
              />
            </Field>
          ) : null}
          <Field label="Manuscript objective" error={errors.objective?.message}>
            <textarea className={inputClass} rows={4} {...register("objective")} />
          </Field>
          <Field label="Keywords" error={errors.keywords?.message}>
            <input className={inputClass} placeholder="method, dataset, theory, intervention, archive, model" {...register("keywords")} />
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
