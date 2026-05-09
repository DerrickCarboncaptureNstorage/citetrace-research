export type RequirementStatus = "Complete" | "Missing" | "Needs Review";
export type ReviewStatus = "Not started" | "Drafted" | "Needs Review" | "Approved";
export type ProjectStatus = "Planning" | "Drafting" | "Integrity Review" | "Ready for author review";
export type EvidenceStrength = "Strong" | "Moderate" | "Weak" | "Unsupported";
export type ClaimType = "Direct evidence" | "Inference" | "Background" | "Author's own result";
export type IssueSeverity = "High" | "Medium" | "Low";

export type JournalProfile = {
  id: string;
  name: string;
  publisherStyle: string;
  recommendedStructure: string[];
  abstractRequirements: string;
  highlightsRequired: boolean;
  graphicalAbstractRequired: boolean;
  competingInterestsRequired: boolean;
  fundingStatementRequired: boolean;
  dataAvailabilityRequired: boolean;
  aiUseDisclosureRequired: boolean;
  referenceStyleNotes: string;
  figureTableRules: string;
  ethicsStatementRequired: boolean;
  supplementaryMaterialNotes: string;
};

export type ManuscriptProject = {
  id: string;
  userId?: string;
  title: string;
  researchField: string;
  articleType: string;
  abstractOrIdea: string;
  targetJournal: string;
  journalProfileId: string;
  keywords: string[];
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
};

export type ChecklistItem = {
  id: string;
  requirementName: string;
  status: RequirementStatus;
  notes: string;
  recommendedAction: string;
};

export type EvidenceItem = {
  id: string;
  projectId?: string;
  userId?: string;
  claim: string;
  sourceTitle: string;
  authors: string;
  year: string;
  doiOrUrl: string;
  evidenceExcerpt: string;
  evidenceStrength: EvidenceStrength;
  claimType: ClaimType;
  needsAuthorReview: boolean;
  notes: string;
};

export type ManuscriptSection = {
  id: string;
  projectId?: string;
  userId?: string;
  name: string;
  draftText: string;
  linkedEvidenceCount: number;
  unsupportedClaimCount: number;
  authorReviewStatus: ReviewStatus;
  lastUpdated: string;
};

export type IntegrityIssue = {
  id: string;
  severity: IssueSeverity;
  issueTitle: string;
  explanation: string;
  recommendedFix: string;
};

export type AuditLogEvent = {
  id: string;
  projectId?: string;
  userId?: string;
  action: string;
  actor: string;
  details: string;
  createdAt: string;
};

export type AgentResult<T = unknown> = {
  agentName: string;
  status: "not_implemented" | "completed";
  message: string;
  data: T | null;
};

export type PersistenceMode = "supabase" | "mock";

export type PersistenceResult<T> = {
  data: T;
  mode: PersistenceMode;
  notice?: string;
};
