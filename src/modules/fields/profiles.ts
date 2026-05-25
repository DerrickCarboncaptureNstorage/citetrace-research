import type { ResearchFieldProfile } from "@/modules/core/types";
import { researchCategoryProfiles } from "@/modules/categories/profiles";

export const researchFieldProfiles: ResearchFieldProfile[] = [
  {
    id: "generic-academic-research",
    name: "Generic Academic Research",
    expectedEvidenceTypes: ["Peer-reviewed literature", "Primary sources", "Datasets", "Method notes", "Author-owned results"],
    commonManuscriptRisks: ["Unsupported claims", "Incomplete citation traceability", "Missing limitations", "Unclear contribution statement"],
    reproducibilityChecks: ["Methods are described with enough detail for review", "Data or source availability is stated", "Analysis assumptions are documented"],
    ethicsComplianceConsiderations: ["Conflict of interest disclosure", "Funding statement", "AI-use disclosure", "Discipline-appropriate ethics statement"],
    recommendedManuscriptStructureNotes: ["Use the target journal structure first", "Keep claims linked to evidence rows", "Separate results from interpretation"],
    fieldSpecificIntegrityChecks: ["Major claims have source links", "Declarations are present", "References are verifiable"]
  },
  {
    id: "stem-engineering",
    name: "STEM / Engineering",
    expectedEvidenceTypes: ["Experimental data", "Simulation outputs", "Design specifications", "Benchmark datasets", "Technical standards"],
    commonManuscriptRisks: ["Insufficient method detail", "Unreported assumptions", "Missing uncertainty discussion", "Overgeneralized performance claims"],
    reproducibilityChecks: ["Parameters and units are reported", "Code or model availability is addressed", "Calibration and validation steps are described"],
    ethicsComplianceConsiderations: ["Safety constraints", "Funding and competing interests", "Data/software licensing", "AI/tool disclosure"],
    recommendedManuscriptStructureNotes: ["Separate methods, validation, results, and limitations", "Include figure/table captions with enough standalone context"],
    fieldSpecificIntegrityChecks: ["Claims distinguish measured results from modeled results", "Performance comparisons cite comparable baselines"]
  },
  {
    id: "medical-health-sciences",
    name: "Medical / Health Sciences",
    expectedEvidenceTypes: ["Clinical literature", "Trial records", "Observational datasets", "Protocols", "Ethics approvals"],
    commonManuscriptRisks: ["Missing ethics approval details", "Overstated clinical implications", "Incomplete population or limitation reporting", "Unclear data availability"],
    reproducibilityChecks: ["Study design and inclusion criteria are clear", "Statistical methods are described", "Protocol or registration details are cited when applicable"],
    ethicsComplianceConsiderations: ["IRB/ethics approval", "Consent language", "Patient privacy", "Clinical trial registration", "Funding and competing interests"],
    recommendedManuscriptStructureNotes: ["Follow journal and reporting guideline requirements where applicable", "Keep clinical claims tightly tied to evidence"],
    fieldSpecificIntegrityChecks: ["Do not imply clinical guidance beyond evidence", "Human/animal research statements are present where relevant"]
  },
  {
    id: "social-sciences",
    name: "Social Sciences",
    expectedEvidenceTypes: ["Survey instruments", "Interview excerpts", "Administrative data", "Statistical models", "Theory literature"],
    commonManuscriptRisks: ["Insufficient sampling detail", "Unclear construct definitions", "Unsupported causal language", "Missing ethics/consent discussion"],
    reproducibilityChecks: ["Sampling and coding procedures are documented", "Measures and model specifications are clear", "Data access limits are explained"],
    ethicsComplianceConsiderations: ["Participant consent", "Privacy and anonymization", "IRB/ethics review", "Community or stakeholder sensitivities"],
    recommendedManuscriptStructureNotes: ["Separate theory, methods, findings, and interpretation", "State positionality or limitations when appropriate"],
    fieldSpecificIntegrityChecks: ["Causal claims are supported by design", "Qualitative evidence is attributed and anonymized as needed"]
  },
  {
    id: "environmental-science",
    name: "Environmental Science",
    expectedEvidenceTypes: ["Field observations", "Remote sensing data", "Lab measurements", "Model outputs", "Policy or monitoring datasets"],
    commonManuscriptRisks: ["Spatial/temporal scope overreach", "Insufficient uncertainty discussion", "Missing data provenance", "Unclear methods for derived variables"],
    reproducibilityChecks: ["Location, time period, and units are documented", "Data processing steps are traceable", "Model assumptions are stated"],
    ethicsComplianceConsiderations: ["Permits and field access", "Indigenous/community considerations", "Data licensing", "Funding and competing interests"],
    recommendedManuscriptStructureNotes: ["Make study area, methods, results, and limitations easy to audit", "Tie environmental claims to measured or modeled evidence"],
    fieldSpecificIntegrityChecks: ["Do not generalize beyond spatial/temporal evidence", "Data sources and transformations are visible"]
  },
  {
    id: "business-management",
    name: "Business / Management",
    expectedEvidenceTypes: ["Case materials", "Survey data", "Financial or operational datasets", "Interview evidence", "Theory literature"],
    commonManuscriptRisks: ["Anecdotal claims without evidence", "Unclear sample or firm context", "Overstated managerial implications", "Confidentiality gaps"],
    reproducibilityChecks: ["Data source and sample criteria are documented", "Measures and models are explained", "Case selection rationale is clear"],
    ethicsComplianceConsiderations: ["Confidential business data", "Participant consent", "Conflicts of interest", "Funding and affiliation disclosures"],
    recommendedManuscriptStructureNotes: ["Separate empirical findings from managerial recommendations", "Document context limits clearly"],
    fieldSpecificIntegrityChecks: ["Recommendations trace to evidence", "Confidential or proprietary sources are handled appropriately"]
  },
  {
    id: "computer-science-ai",
    name: "Computer Science / AI",
    expectedEvidenceTypes: ["Code repositories", "Benchmark datasets", "Experiment logs", "Model cards", "Evaluation metrics", "System designs"],
    commonManuscriptRisks: ["Missing baseline comparisons", "Unclear dataset provenance", "Overstated model capability", "Insufficient reproducibility artifacts"],
    reproducibilityChecks: ["Code, data, and environment details are addressed", "Hyperparameters and evaluation splits are documented", "Metrics and baselines are justified"],
    ethicsComplianceConsiderations: ["Data privacy", "Bias and fairness", "Model misuse risks", "Licensing", "AI-use disclosure"],
    recommendedManuscriptStructureNotes: ["Keep method, experiments, ablations, results, and limitations distinct", "State compute and data constraints where relevant"],
    fieldSpecificIntegrityChecks: ["Claims match evaluation scope", "Datasets and model outputs are not misrepresented"]
  },
  {
    id: "humanities",
    name: "Humanities",
    expectedEvidenceTypes: ["Primary texts", "Archival materials", "Critical editions", "Historical records", "Interpretive scholarship"],
    commonManuscriptRisks: ["Unclear source provenance", "Overextended interpretation", "Missing translation or edition details", "Insufficient engagement with scholarship"],
    reproducibilityChecks: ["Primary source editions and archives are identified", "Translations or interpretive choices are documented", "Citation details support source verification"],
    ethicsComplianceConsiderations: ["Cultural sensitivity", "Archive permissions", "Community context", "Attribution and intellectual property"],
    recommendedManuscriptStructureNotes: ["Make interpretive claims traceable to primary or secondary sources", "Clarify scope and historiographic context"],
    fieldSpecificIntegrityChecks: ["Primary-source claims are cited precisely", "Interpretations are distinguished from source description"]
  },
  {
    id: "geoscience-earth-sciences",
    name: "Geoscience / Earth Sciences",
    expectedEvidenceTypes: ["Field measurements", "Core/log data", "Geochemical analyses", "Geophysical datasets", "Remote sensing", "Model outputs"],
    commonManuscriptRisks: ["Spatial extrapolation beyond data", "Unclear stratigraphic or sampling context", "Missing uncertainty/quality control", "Unsupported subsurface interpretations"],
    reproducibilityChecks: ["Coordinates, sampling methods, units, and processing steps are documented", "Model and interpretation assumptions are visible", "Datasets or repositories are cited where available"],
    ethicsComplianceConsiderations: ["Permits and field access", "Indigenous/community land considerations", "Data ownership", "Funding and competing interests"],
    recommendedManuscriptStructureNotes: ["Make methods, study area, results, interpretation, and uncertainty easy to inspect", "CCUS, environmental, and energy-transition projects can use this as a specialized profile"],
    fieldSpecificIntegrityChecks: ["Separate observations from interpretations", "Tie subsurface or regional claims to traceable evidence"]
  }
];

export function getResearchFieldProfile(profileNameOrId: string) {
  const fieldProfile = researchFieldProfiles.find((profile) => profile.id === profileNameOrId || profile.name === profileNameOrId);
  if (fieldProfile) {
    return fieldProfile;
  }

  const category = researchCategoryProfiles.find((profile) => profile.id === profileNameOrId || profile.name === profileNameOrId);
  if (!category) {
    return researchFieldProfiles[0];
  }

  return {
    id: category.id,
    name: category.name,
    expectedEvidenceTypes: category.commonEvidenceTypes,
    commonManuscriptRisks: category.commonIntegrityRisks,
    reproducibilityChecks: category.reviewerStyleChecks,
    ethicsComplianceConsiderations: category.commonJournalComplianceConcerns,
    recommendedManuscriptStructureNotes: category.typicalManuscriptSections,
    fieldSpecificIntegrityChecks: category.commonIntegrityRisks
  };
}
