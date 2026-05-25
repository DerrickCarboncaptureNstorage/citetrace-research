export type RequirementStatus = "Complete" | "Missing" | "Needs Review";
export type ReviewStatus = "Not started" | "Drafted" | "Needs Review" | "Approved";
export type ProjectStatus = "Planning" | "Drafting" | "Integrity Review" | "Ready for author review";
export type EvidenceStrength = "Strong" | "Moderate" | "Weak" | "Unsupported";
export type ClaimType = "Direct evidence" | "Inference" | "Background" | "Author's own result";
export type IssueSeverity = "Critical" | "High" | "Medium" | "Low";
export type IntegrityCategory = "Evidence" | "Citation" | "Journal Compliance" | "Responsible AI" | "Manuscript Completeness" | "Auditability" | "Author Review";
export type ComplianceStatus = "Complete" | "Missing" | "Needs Review" | "Not Applicable";
export type JournalVerificationStatus = "Verified" | "Needs Author Confirmation" | "Outdated" | "Unknown";
export type JournalConfidenceLevel = "High" | "Medium" | "Low";
export type JournalRequirementApplicability = "Required" | "Recommended" | "Varies by Journal" | "Not Required" | "Unknown";
export type RetrievalSource = "RAG" | "Uploaded PDF" | "Dataset" | "Manual";
export type EvidenceProposalStatus = "Draft" | "Accepted" | "Rejected";
export type SourceType = "PDF" | "Dataset" | "Notes" | "Web" | "DOI" | "Manual" | "Manuscript Upload";
export type SourceVerificationStatus = "Unverified" | "Needs Review" | "Verified" | "Rejected";
export type SourceIngestionStatus = "Registered" | "Uploaded" | "Extracted" | "Chunked" | "Failed" | "Needs Review";
export type RagRunStatus = "Not configured" | "Queued" | "Running" | "Completed" | "Failed";
export type EmbeddingStatus = "Not started" | "Pending" | "Embedded" | "Failed" | "Needs Review";
export type EvidencePassportStatus = "Complete" | "Needs Review" | "High Risk" | "Missing Evidence";
export type EvidencePassportAudience = "Supervisor review" | "Co-author review" | "Journal preparation" | "Research integrity audit";
export type AiDisclosureStatus = "Not Started" | "Drafted" | "Needs Review" | "Approved";
export type ReproducibilityStatus = "Complete" | "Needs Review" | "Missing Critical Detail" | "Not Applicable";
export type DataValidationStatus = "Supported" | "Needs Review" | "Unsupported" | "Not Assessable" | "Contradiction Risk";
export type ContradictionStatus = "No Issue Detected" | "Needs Balance" | "Potential Contradiction" | "Weak Support" | "Not Assessable";
export type DraftSection =
  | "Title suggestions"
  | "Abstract draft"
  | "Introduction draft"
  | "Literature Review / Background draft"
  | "Methods draft"
  | "Results draft"
  | "Discussion draft"
  | "Conclusion draft"
  | "Limitations draft";
export type DraftAgentOutputStatus = "Refused" | "Needs Review" | "Accepted" | "Edited" | "Rejected";
export type DraftReadinessStatus = "Ready" | "Warning" | "Blocked";
export type RejectionRiskStatus = "Open" | "Needs Review" | "Resolved" | "Not Applicable";
export type RejectionRiskCategory =
  | "Journal scope mismatch"
  | "Weak novelty statement"
  | "Missing required sections"
  | "Missing AI-use disclosure"
  | "Missing data availability statement"
  | "Missing declaration of competing interests"
  | "Missing funding statement"
  | "Missing ethics statement where applicable"
  | "Weak or unsupported evidence"
  | "High claim-risk concentration"
  | "Poor source traceability"
  | "Weak reproducibility"
  | "Data-to-claim validation gaps"
  | "Contradictory evidence not addressed"
  | "Reviewer risk unresolved"
  | "Incomplete Evidence Passport"
  | "Incomplete Export Pack";
export type RejectionRiskWorkspaceModule =
  | "Project Overview"
  | "Journal Compliance"
  | "Journal Checklist"
  | "AI Disclosure"
  | "Manuscript Sections"
  | "Evidence Matrix"
  | "Source Library"
  | "Claim Risk Score"
  | "Reproducibility"
  | "Data Validator"
  | "Contradictions"
  | "Integrity Review"
  | "Reviewer Risk"
  | "Evidence Passport"
  | "Export Pack"
  | "Audit Log";
export type ReproducibilityCategory =
  | "Methods"
  | "Data Sources"
  | "Sample/Data Size"
  | "Software/Tools"
  | "Parameters/Settings"
  | "Models/Assumptions"
  | "Experimental Protocol"
  | "Statistical Methods"
  | "Code Availability"
  | "Data Availability"
  | "Uncertainty/Limitations"
  | "Ethics/Approval"
  | "Field Profile";
export type ClaimRiskLevel = "Low" | "Medium" | "High" | "Critical";
export type ClaimRiskCategory =
  | "Unsupported claim"
  | "Weak evidence"
  | "Missing citation"
  | "Missing DOI/URL"
  | "Unverified by author"
  | "Overclaiming risk"
  | "Inference risk"
  | "Source traceability gap"
  | "Journal compliance dependency"
  | "Responsible AI review gap";
export type ReviewerRiskCategory =
  | "Novelty risk"
  | "Evidence support risk"
  | "Citation coverage risk"
  | "Methods/reproducibility risk"
  | "Journal fit risk"
  | "Ethics/compliance risk"
  | "AI disclosure risk"
  | "Data availability risk"
  | "Overclaiming risk"
  | "Weak discussion/limitations risk"
  | "Reviewer 2 challenge risk";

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
  researchCategory?: string;
  researchField: string;
  articleType: string;
  abstractOrIdea: string;
  targetJournal: string;
  journalProfileId: string;
  selectedJournalId?: string;
  keywords: string[];
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
};

export type PublisherRecord = {
  id: string;
  name: string;
  websiteUrl: string;
  notes: string;
  verificationStatus: JournalVerificationStatus;
  confidenceLevel: JournalConfidenceLevel;
  lastVerifiedDate: string;
};

export type JournalArticleTypeRecord = {
  id: string;
  journalId: string;
  name: string;
  notes: string;
  sourceUrl: string;
  lastCheckedDate: string;
  verificationStatus: JournalVerificationStatus;
};

export type JournalRequirementRecord = {
  id: string;
  journalId: string;
  requirementKey: string;
  requirementName: string;
  applicability: JournalRequirementApplicability;
  details: string;
  sourceUrl: string;
  lastCheckedDate: string;
  verificationStatus: JournalVerificationStatus;
  confidenceLevel: JournalConfidenceLevel;
};

export type JournalAiPolicyRecord = {
  id: string;
  journalId: string;
  policyUrl: string;
  policySummary: string;
  disclosureRequired: JournalRequirementApplicability;
  lastCheckedDate: string;
  verificationStatus: JournalVerificationStatus;
  confidenceLevel: JournalConfidenceLevel;
};

export type JournalGuidelineSourceRecord = {
  id: string;
  journalId: string;
  sourceType: "Author Guidelines" | "AI Policy" | "Ethics Policy" | "Data Policy" | "Publisher Policy";
  title: string;
  url: string;
  lastCheckedDate: string;
  verificationStatus: JournalVerificationStatus;
  notes: string;
};

export type JournalVerificationLogRecord = {
  id: string;
  journalId: string;
  checkedAt: string;
  checkedBy: string;
  status: JournalVerificationStatus;
  sourceUrl: string;
  notes: string;
};

export type JournalMetadataRecord = {
  id: string;
  name: string;
  publisherId: string;
  publisherName: string;
  issn?: string;
  eissn?: string;
  discipline: string;
  category: string;
  authorGuidelinesUrl: string;
  aiPolicyUrl: string;
  articleTypes: JournalArticleTypeRecord[];
  requirements: JournalRequirementRecord[];
  aiPolicy: JournalAiPolicyRecord;
  guidelineSources: JournalGuidelineSourceRecord[];
  verificationLogs: JournalVerificationLogRecord[];
  referenceStyleNote: string;
  lastVerifiedDate: string;
  verificationStatus: JournalVerificationStatus;
  confidenceLevel: JournalConfidenceLevel;
  needsAuthorConfirmation: boolean;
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

export type ResearchFieldProfile = {
  id: string;
  name: string;
  expectedEvidenceTypes: string[];
  commonManuscriptRisks: string[];
  reproducibilityChecks: string[];
  ethicsComplianceConsiderations: string[];
  recommendedManuscriptStructureNotes: string[];
  fieldSpecificIntegrityChecks: string[];
};

export type ResearchCategoryProfile = {
  id: string;
  name: string;
  description: string;
  commonArticleTypes: string[];
  typicalManuscriptSections: string[];
  commonEvidenceTypes: string[];
  commonIntegrityRisks: string[];
  commonJournalComplianceConcerns: string[];
  reviewerStyleChecks: string[];
  recommendedAuthorWarnings: string[];
};

export type EvidenceProposal = {
  id: string;
  projectId?: string;
  sourceChunkId?: string;
  proposedClaim: string;
  sourceTitle: string;
  authors: string;
  year: string;
  doiOrUrl: string;
  evidenceExcerpt: string;
  evidenceStrength: EvidenceStrength;
  claimType: ClaimType;
  retrievalSource: RetrievalSource;
  authorVerificationRequired: boolean;
  authorVerified: boolean;
  needsAuthorReview: boolean;
  notes: string;
  status: EvidenceProposalStatus;
  warnings: string[];
  createdAt: string;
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

export type ManuscriptIntakeMethod = "Upload" | "Paste" | "Manual section";
export type ManuscriptIntakeFormat = "TXT" | "Markdown" | "DOCX" | "PDF" | "Pasted text" | "Manual section" | "Unsupported";
export type ManuscriptExtractionStatus = "Extracted" | "Needs Review" | "Not configured" | "Failed";
export type ManuscriptSectionDetectionStatus = "Pending Review" | "Accepted" | "Rejected" | "Missing / Needs Author Review";
export type DocumentExtractionStatus = "Extracted" | "Needs Review" | "Unsupported" | "Failed Safely" | "No Selectable Text";

export type ExtractedDocumentBlock = {
  index: number;
  text: string;
  blockType: "heading" | "paragraph" | "table" | "page_break";
  headingLevel?: number;
};

export type DocumentExtractionResult = {
  fileName: string;
  fileType: ManuscriptIntakeFormat | "DOC";
  extractionStatus: DocumentExtractionStatus;
  extractionMethod: "plain_text" | "markdown" | "docx_xml" | "pdf_selectable_text" | "unsupported" | "failed_safely";
  extractedText: string;
  extractedBlocks: ExtractedDocumentBlock[];
  detectedHeadings: Array<{ text: string; level?: number; index: number }>;
  warnings: string[];
  confidence: "High" | "Medium" | "Low";
  errorMessage?: string;
};

export type DetectedManuscriptSection = {
  id: string;
  projectId: string;
  originalName: string;
  originalHeading?: string;
  name: string;
  normalizedSectionType: string;
  text: string;
  status: ManuscriptSectionDetectionStatus;
  authorReviewStatus: ReviewStatus;
  confidence: "High" | "Medium" | "Low";
  source: ManuscriptIntakeMethod;
  extractionBasis: string;
  warning?: string;
  order: number;
  startLine?: number;
  endLine?: number;
  notes: string;
};

export type RawReferenceBlock = {
  id: string;
  projectId: string;
  uploadId?: string;
  rawText: string;
  parserStatus: "Detected" | "Not Detected" | "Needs Review";
  citationPatterns?: string[];
  createdAt: string;
};

export type ManuscriptIntakeResult = {
  id: string;
  projectId: string;
  sourceDocument?: SourceDocument;
  method: ManuscriptIntakeMethod;
  format: ManuscriptIntakeFormat;
  status: ManuscriptExtractionStatus;
  message: string;
  detectedSections: DetectedManuscriptSection[];
  rawReferenceBlock?: RawReferenceBlock;
  confidenceSummary?: Record<"High" | "Medium" | "Low", number>;
  citationMetadata?: {
    inTextCitationCount: number;
    examples: string[];
    status: "Needs verification";
  };
  documentExtraction?: DocumentExtractionResult;
  extractionMode?: "deterministic_smart";
  expectedMissingSections?: DetectedManuscriptSection[];
  warnings: string[];
  createdAt: string;
};

export type IntegrityIssue = {
  id: string;
  severity: IssueSeverity;
  category: IntegrityCategory;
  issueTitle: string;
  explanation: string;
  recommendedFix: string;
  relatedId?: string;
};

export type IntegrityReviewResult = {
  id: string;
  projectId?: string;
  reviewType: "MVP deterministic integrity review";
  status: "Completed";
  score: number;
  scoreExplanation: string;
  issues: IntegrityIssue[];
  severitySummary: Record<IssueSeverity, number>;
  categorySummary: Record<IntegrityCategory, number>;
  createdAt: string;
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

export type JournalComplianceIssue = {
  id: string;
  reviewId?: string;
  projectId?: string;
  requirementKey: string;
  requirementName: string;
  status: ComplianceStatus;
  severity: IssueSeverity;
  explanation: string;
  recommendedAction: string;
  profileSource: string;
  sourceUrl?: string;
  lastCheckedDate?: string;
  verificationStatus?: JournalVerificationStatus;
  resolved: boolean;
  createdAt: string;
  updatedAt: string;
};

export type JournalComplianceReview = {
  id: string;
  projectId: string;
  userId?: string;
  journalProfileId: string;
  journalProfileName: string;
  status: ComplianceStatus;
  summary: string;
  issueCount: number;
  createdAt: string;
  updatedAt: string;
  issues: JournalComplianceIssue[];
};

export type AiDisclosureAnswers = {
  literatureSearch: boolean;
  sourceSummarisation: boolean;
  evidenceExtraction: boolean;
  manuscriptDrafting: boolean;
  languageEditing: boolean;
  dataAnalysis: boolean;
  figuresTables: boolean;
  humanReviewCompleted: boolean;
  outputsVerifiedByAuthor: boolean;
};

export type AiUseDisclosureRecord = {
  id: string;
  projectId: string;
  userId?: string;
  status: AiDisclosureStatus;
  answers: AiDisclosureAnswers;
  draftStatement: string;
  warnings: string[];
  createdAt: string;
  updatedAt: string;
};

export type ExportPackRisk = {
  id: string;
  severity: IssueSeverity;
  category: "Evidence" | "Source Library" | "Journal Compliance" | "Responsible AI" | "Integrity Review" | "Audit";
  title: string;
  recommendedAction: string;
};

export type ReviewerRiskItem = {
  id: string;
  riskTitle: string;
  category: ReviewerRiskCategory;
  severity: IssueSeverity;
  explanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  relatedSectionOrEvidenceId?: string;
};

export type ReviewerRiskSimulationResult = {
  id: string;
  projectId: string;
  userId?: string;
  reviewType: "MVP deterministic reviewer risk simulation";
  score: number;
  scoreExplanation: string;
  risks: ReviewerRiskItem[];
  severitySummary: Record<IssueSeverity, number>;
  categorySummary: Record<ReviewerRiskCategory, number>;
  createdAt: string;
};

export type ClaimRiskScore = {
  id: string;
  projectId: string;
  evidenceItemId: string;
  userId?: string;
  claimText: string;
  score: number;
  level: ClaimRiskLevel;
  categories: ClaimRiskCategory[];
  riskExplanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  authorVerificationStatus: "Author verified" | "Needs Review";
  linkedSourceMetadata: {
    sourceTitle: string;
    authors: string;
    year: string;
    doiOrUrl: string;
    retrievalSource: RetrievalSource;
  };
  createdAt: string;
};

export type ReproducibilityChecklistItem = {
  id: string;
  requirementName: string;
  category: ReproducibilityCategory;
  status: ReproducibilityStatus;
  severity: IssueSeverity;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  relatedManuscriptSection?: string;
};

export type ReproducibilityIssue = {
  id: string;
  issueTitle: string;
  category: ReproducibilityCategory;
  severity: IssueSeverity;
  explanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  relatedManuscriptSection?: string;
};

export type ReproducibilityReviewResult = {
  id: string;
  projectId: string;
  userId?: string;
  reviewType: "MVP deterministic methods reproducibility review";
  status: ReproducibilityStatus;
  score: number;
  scoreExplanation: string;
  issues: ReproducibilityIssue[];
  checklist: ReproducibilityChecklistItem[];
  fieldProfileChecks: ReproducibilityChecklistItem[];
  severitySummary: Record<IssueSeverity, number>;
  categorySummary: Record<ReproducibilityCategory, number>;
  createdAt: string;
};

export type DataValidationItem = {
  id: string;
  projectId: string;
  evidenceItemId?: string;
  manuscriptSection?: string;
  claimText: string;
  linkedEvidence?: {
    id: string;
    sourceTitle: string;
    evidenceStrength: EvidenceStrength;
  };
  linkedSource?: {
    id?: string;
    title: string;
    sourceType?: SourceType;
  };
  linkedDataset?: {
    id: string;
    title: string;
    sourceType: SourceType;
  };
  validationStatus: DataValidationStatus;
  severity: IssueSeverity;
  explanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  authorVerificationStatus: "Author verified" | "Needs Review";
  createdAt: string;
};

export type DataValidationResult = {
  id: string;
  projectId: string;
  userId?: string;
  reviewType: "MVP deterministic data-to-claim validation";
  score: number;
  scoreExplanation: string;
  items: DataValidationItem[];
  statusSummary: Record<DataValidationStatus, number>;
  severitySummary: Record<IssueSeverity, number>;
  createdAt: string;
};

export type ContradictionRiskItem = {
  id: string;
  projectId: string;
  evidenceItemId?: string;
  relatedClaim: string;
  relatedSourceOrEvidence?: {
    id?: string;
    title: string;
    evidenceStrength?: EvidenceStrength;
  };
  status: ContradictionStatus;
  severity: IssueSeverity;
  explanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  authorVerificationStatus: "Author verified" | "Needs Review";
  createdAt: string;
};

export type ContradictionReviewResult = {
  id: string;
  projectId: string;
  userId?: string;
  reviewType: "MVP deterministic contradiction-risk review";
  score: number;
  scoreExplanation: string;
  items: ContradictionRiskItem[];
  statusSummary: Record<ContradictionStatus, number>;
  severitySummary: Record<IssueSeverity, number>;
  createdAt: string;
};

export type RejectionRiskItem = {
  id: string;
  projectId: string;
  riskTitle: string;
  riskCategory: RejectionRiskCategory;
  severity: IssueSeverity;
  explanation: string;
  evidenceBasis: string;
  recommendedAuthorAction: string;
  relatedWorkspaceModule: RejectionRiskWorkspaceModule;
  status: RejectionRiskStatus;
  createdAt: string;
};

export type RejectionRiskMapResult = {
  id: string;
  projectId: string;
  userId?: string;
  reviewType: "MVP deterministic journal rejection risk map";
  score: number;
  scoreExplanation: string;
  items: RejectionRiskItem[];
  severitySummary: Record<IssueSeverity, number>;
  categorySummary: Record<RejectionRiskCategory, number>;
  statusSummary: Record<RejectionRiskStatus, number>;
  createdAt: string;
};

export type DraftReadinessItem = {
  id: string;
  label: string;
  status: DraftReadinessStatus;
  detail: string;
};

export type DraftAgentOutput = {
  id: string;
  projectId: string;
  userId?: string;
  section: DraftSection;
  status: DraftAgentOutputStatus;
  label: "Draft text — author review required.";
  draftText: string;
  warnings: string[];
  readinessChecklist: DraftReadinessItem[];
  evidenceIds: string[];
  sourceReferences: string[];
  providerStatus: "Not configured" | "Configured" | "Error";
  providerMessage: string;
  createdAt: string;
  updatedAt: string;
};

export type SourceDocument = {
  id: string;
  projectId?: string;
  userId?: string;
  title: string;
  authors: string;
  year: string;
  doi: string;
  url: string;
  venue: string;
  sourceType: SourceType;
  verificationStatus: SourceVerificationStatus;
  authorVerified: boolean;
  notes: string;
  storagePath?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSize?: number;
  ingestionStatus: SourceIngestionStatus;
  chunkCount: number;
  lastIngestedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type DocumentChunk = {
  id: string;
  sourceDocumentId: string;
  projectId: string;
  userId?: string;
  chunkIndex: number;
  content: string;
  pageNumber?: number;
  sectionHeading?: string;
  tokenCount?: number;
  embeddingStatus: EmbeddingStatus;
  embeddingModel?: string;
  embeddingDimensions?: number;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type RagRun = {
  id: string;
  projectId: string;
  userId?: string;
  runType: "ingestion" | "embedding" | "retrieval" | "context_packet";
  status: RagRunStatus;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  message: string;
  createdAt: string;
  updatedAt: string;
};

export type RetrievalMatch = {
  chunk: DocumentChunk;
  source: Pick<SourceDocument, "id" | "title" | "authors" | "year" | "doi" | "url" | "venue" | "sourceType" | "verificationStatus" | "authorVerified">;
  score: number;
  matchType: "vector" | "keyword" | "hybrid";
  evidenceExcerpt: string;
};

export type SourceGroundedContextPacket = {
  query: string;
  matches: RetrievalMatch[];
  warnings: string[];
  generatedAt: string;
};

export type EvidencePassportEvidenceRow = {
  id: string;
  claim: string;
  sourceTitle: string;
  authors: string;
  year: string;
  doiOrUrl: string;
  evidenceExcerpt: string;
  evidenceStrength: EvidenceStrength;
  claimType: ClaimType;
  retrievalSource: RetrievalSource;
  authorVerified: boolean;
  reviewStatus: "Author verified" | "Needs Review";
  notes: string;
};

export type EvidencePassportScores = {
  citationCoverage: number;
  authorVerificationCoverage: number;
  unsupportedClaimRisk: number;
  journalComplianceCompleteness: number;
  sourceTraceabilityCompleteness: number;
};

export type EvidencePassport = {
  id: string;
  projectId: string;
  userId?: string;
  status: EvidencePassportStatus;
  exportAudience: EvidencePassportAudience;
  scores: EvidencePassportScores;
  scoreExplanation: string;
  generatedAt: string;
  projectDetails: Pick<ManuscriptProject, "title" | "researchField" | "articleType" | "targetJournal" | "keywords" | "status">;
  journalProfileName: string;
  researchFieldProfileName: string;
  sourceSummary: {
    totalSources: number;
    verifiedSources: number;
    sourcesNeedingReview: number;
    chunkCount: number;
  };
  evidenceRows: EvidencePassportEvidenceRow[];
  contextPacketSummaries: Array<{
    query: string;
    matchCount: number;
    warnings: string[];
    generatedAt: string;
  }>;
  proposalSummary: {
    accepted: number;
    rejected: number;
    draft: number;
  };
  complianceSummary: {
    status: ComplianceStatus | "Not Run";
    issueCount: number;
    unresolvedIssueCount: number;
  };
  aiDisclosureSummary: {
    status: AiDisclosureStatus | "Not Run";
    usedFor: string[];
    humanReviewCompleted: boolean;
    outputsVerifiedByAuthor: boolean;
  };
  claimRiskSummary: {
    totalClaims: number;
    low: number;
    medium: number;
    high: number;
    critical: number;
    averageScore: number;
    highestRiskClaims: Array<{
      evidenceItemId: string;
      claimText: string;
      score: number;
      level: ClaimRiskLevel;
      categories: ClaimRiskCategory[];
    }>;
  };
  integritySummary: {
    score?: number;
    issueCount: number;
    criticalOrHighIssueCount: number;
  };
  auditLogSummary: {
    eventCount: number;
    lastEventAt?: string;
  };
  warnings: string[];
};

export type ResearchIntegrityExportPack = {
  id: string;
  projectId: string;
  generatedAt: string;
  label: "Research integrity support document, not a guarantee of publication or peer-review acceptance.";
  projectSummary: Pick<ManuscriptProject, "title" | "researchField" | "articleType" | "targetJournal" | "keywords" | "status" | "updatedAt">;
  journalProfileName: string;
  researchFieldProfileName: string;
  sourceSummary: {
    totalSources: number;
    verifiedSources: number;
    sourcesNeedingReview: number;
    chunkCount: number;
  };
  evidenceSummary: {
    totalEvidenceRows: number;
    unsupportedRows: number;
    weakRows: number;
    rowsNeedingAuthorReview: number;
    rowsMissingCitationLocator: number;
  };
  evidenceRows: EvidenceItem[];
  evidencePassport?: EvidencePassport;
  aiDisclosure?: AiUseDisclosureRecord;
  complianceReview?: JournalComplianceReview;
  integrityReview?: IntegrityReviewResult;
  auditLogSummary: {
    eventCount: number;
    lastEventAt?: string;
    recentEvents: AuditLogEvent[];
  };
  unresolvedRisks: ExportPackRisk[];
  summaryText: string;
};

export type RagPipelineStatus = {
  sourceCount: number;
  chunkCount: number;
  embeddedChunkCount: number;
  unembeddedChunkCount: number;
  failedEmbeddingCount: number;
  latestRun?: RagRun;
  ingestionStatus: RagRunStatus;
  chunkingStatus: RagRunStatus;
  embeddingStatus: RagRunStatus;
  retrievalStatus: RagRunStatus;
};

export type PersistenceMode = "supabase" | "mock";

export type PersistenceResult<T> = {
  data: T;
  mode: PersistenceMode;
  notice?: string;
};
