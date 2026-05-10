import { z } from "zod";

export const newProjectSchema = z.object({
  title: z.string().min(8, "Use a clear manuscript title."),
  researchField: z.string().min(2, "Select or enter a research field."),
  articleType: z.string().min(2, "Article type is required."),
  targetJournal: z.string().min(2, "Target journal is required."),
  selectedJournalId: z.string().optional(),
  manualTargetJournal: z.string().optional(),
  objective: z.string().min(20, "Describe the manuscript objective in at least 20 characters."),
  keywords: z.string().min(2, "Add at least one keyword."),
  authorNotes: z.string().optional(),
  uploadedSourceAvailability: z.enum(["Yes", "No"]),
  dataAvailability: z.enum(["Yes", "No"])
});

export type NewProjectInput = z.infer<typeof newProjectSchema>;
