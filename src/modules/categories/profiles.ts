import type { ResearchCategoryProfile } from "@/modules/core/types";

export const researchCategoryProfiles: ResearchCategoryProfile[] = [
  {
    id: "health-medical-sciences",
    name: "Health & Medical Sciences",
    description: "Clinical, public health, biomedical, health services, and medicine-adjacent manuscripts that require careful ethics, disclosure, and evidence qualification.",
    commonArticleTypes: ["Original research", "Clinical study", "Systematic review", "Scoping review", "Case report", "Protocol", "Brief report"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Methods", "Results", "Discussion", "Limitations", "Ethics statement", "Data availability", "References"],
    commonEvidenceTypes: ["Peer-reviewed literature", "Study protocols", "Clinical or observational datasets", "Registry records", "Guidelines", "Author-owned analyses"],
    commonIntegrityRisks: ["Overstated clinical implications", "Incomplete ethics or consent statements", "Unclear population or sampling details", "Missing limitations", "Unverified AI-use disclosure"],
    commonJournalComplianceConcerns: ["Ethics approval", "Consent", "Trial or protocol registration where applicable", "Data availability", "Competing interests", "Funding", "AI-use disclosure"],
    reviewerStyleChecks: ["Are claims limited to the study design and evidence?", "Are methods and eligibility criteria clear?", "Are ethics, consent, and privacy statements present where applicable?"],
    recommendedAuthorWarnings: ["Do not imply clinical guidance beyond the evidence.", "Verify all health claims against sources and author-owned data.", "Check current reporting and journal policies before submission."]
  },
  {
    id: "engineering-technology",
    name: "Engineering & Technology",
    description: "Applied engineering, design, systems, materials, infrastructure, manufacturing, and technology-development manuscripts.",
    commonArticleTypes: ["Research article", "Technical note", "Design paper", "Methods paper", "Case study", "Conference paper", "Review article"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Problem statement", "Methods", "System design", "Experimental setup", "Validation", "Results", "Discussion", "Conclusion", "References"],
    commonEvidenceTypes: ["Experimental data", "Design specifications", "Simulation outputs", "Benchmark results", "Standards", "Technical documentation"],
    commonIntegrityRisks: ["Missing parameters or assumptions", "Weak validation evidence", "Overgeneralized performance claims", "Incomplete reproducibility details", "Unclear comparison baselines"],
    commonJournalComplianceConcerns: ["Data/code availability", "Funding", "Competing interests", "Figure/table captions", "Supplementary materials", "AI-use disclosure"],
    reviewerStyleChecks: ["Are methods and parameters reproducible?", "Are performance claims supported by comparable evidence?", "Are limitations and assumptions visible?"],
    recommendedAuthorWarnings: ["Distinguish measured results from modeled or inferred results.", "Provide enough technical detail for review.", "Avoid performance claims without traceable evidence."]
  },
  {
    id: "environmental-earth-sciences",
    name: "Environmental & Earth Sciences",
    description: "Environmental science, geoscience, geography, field, laboratory, remote sensing, and earth-system manuscripts.",
    commonArticleTypes: ["Research article", "Review article", "Field study", "Data paper", "Technical note", "Case study", "Policy analysis"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Study area", "Methods", "Data sources", "Results", "Discussion", "Limitations", "Conclusion", "References"],
    commonEvidenceTypes: ["Field observations", "Laboratory measurements", "Remote sensing data", "Monitoring datasets", "Model outputs", "Maps and geospatial data"],
    commonIntegrityRisks: ["Spatial or temporal overreach", "Unclear data provenance", "Missing uncertainty discussion", "Unsupported environmental interpretation", "Incomplete methods detail"],
    commonJournalComplianceConcerns: ["Data availability", "Permits or field access where applicable", "Ethics/community considerations where applicable", "Funding", "Competing interests", "AI-use disclosure"],
    reviewerStyleChecks: ["Are spatial and temporal limits clear?", "Are data sources and transformations traceable?", "Are uncertainty and limitations discussed?"],
    recommendedAuthorWarnings: ["Do not generalize beyond the sampled evidence.", "Keep observations separate from interpretation.", "Verify field, lab, model, and geospatial evidence links."]
  },
  {
    id: "energy-climate-research",
    name: "Energy & Climate Research",
    description: "Energy systems, climate mitigation/adaptation, carbon management, transition pathways, policy, modeling, and technology assessment manuscripts.",
    commonArticleTypes: ["Research article", "Scenario study", "Policy paper", "Review article", "Technical assessment", "Modeling study", "Case study"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Background", "Methods", "Scenario or model assumptions", "Results", "Discussion", "Policy implications", "Limitations", "Conclusion", "References"],
    commonEvidenceTypes: ["Model outputs", "Scenario assumptions", "Technology data", "Policy documents", "Lifecycle or systems data", "Peer-reviewed literature"],
    commonIntegrityRisks: ["Unsupported policy recommendations", "Unclear assumptions", "Overstated climate or deployment implications", "Missing uncertainty sensitivity", "Weak source traceability"],
    commonJournalComplianceConcerns: ["Data/model availability", "Funding", "Competing interests", "AI-use disclosure", "Supplementary assumptions", "Figure/table transparency"],
    reviewerStyleChecks: ["Are assumptions explicit and traceable?", "Are conclusions proportionate to scenarios or evidence?", "Are uncertainty and limitations easy to audit?"],
    recommendedAuthorWarnings: ["Do not frame scenario outputs as predictions.", "Trace policy and technology claims to sources.", "Flag assumptions that require author verification."]
  },
  {
    id: "computer-science-ai",
    name: "Computer Science & AI",
    description: "Computer science, AI/ML, software systems, data science, HCI, cybersecurity, and computational research manuscripts.",
    commonArticleTypes: ["Research article", "Conference paper", "Systems paper", "Benchmark paper", "Methods paper", "Dataset paper", "Review article"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Related work", "Methods", "System design", "Experiments", "Evaluation", "Results", "Discussion", "Limitations", "References"],
    commonEvidenceTypes: ["Code repositories", "Benchmark datasets", "Experiment logs", "Model outputs", "Evaluation metrics", "System architecture notes"],
    commonIntegrityRisks: ["Missing baseline comparisons", "Unclear dataset provenance", "Overstated model capability", "Incomplete reproducibility artifacts", "Unverified AI-use disclosure"],
    commonJournalComplianceConcerns: ["Code/data availability", "Ethics and misuse discussion where applicable", "Funding", "Competing interests", "AI-use disclosure", "Supplementary material"],
    reviewerStyleChecks: ["Are evaluation claims limited to the tested setting?", "Are data, code, and parameters documented?", "Are limitations and misuse risks addressed where relevant?"],
    recommendedAuthorWarnings: ["Do not overstate model generality.", "Verify dataset licenses and provenance.", "Separate system behavior evidence from interpretation."]
  },
  {
    id: "life-sciences",
    name: "Life Sciences",
    description: "Biology, ecology, molecular, agricultural, organismal, and life-science research outside direct clinical framing.",
    commonArticleTypes: ["Research article", "Short communication", "Methods paper", "Data paper", "Review article", "Case study"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Materials and methods", "Results", "Discussion", "Conclusion", "Data availability", "Ethics statement", "References"],
    commonEvidenceTypes: ["Experimental data", "Laboratory notes", "Sequence or assay data", "Field observations", "Datasets", "Peer-reviewed literature"],
    commonIntegrityRisks: ["Incomplete materials or methods", "Missing sample details", "Overextended biological interpretation", "Unclear data availability", "Missing ethics/approval where applicable"],
    commonJournalComplianceConcerns: ["Data availability", "Ethics/approval where applicable", "Funding", "Competing interests", "Supplementary materials", "AI-use disclosure"],
    reviewerStyleChecks: ["Are materials, sample context, and methods sufficiently described?", "Are claims supported by direct evidence?", "Are data and ethics statements present where needed?"],
    recommendedAuthorWarnings: ["Avoid biological conclusions beyond the evidence.", "Verify source and dataset traceability.", "Make experimental and sampling details reviewable."]
  },
  {
    id: "physical-sciences",
    name: "Physical Sciences",
    description: "Chemistry, physics, materials science, astronomy, mathematics-adjacent empirical or theoretical physical science manuscripts.",
    commonArticleTypes: ["Research article", "Theoretical paper", "Methods paper", "Technical note", "Review article", "Communication"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Theory or background", "Methods", "Experimental or computational details", "Results", "Discussion", "Conclusion", "References"],
    commonEvidenceTypes: ["Experimental measurements", "Analytical derivations", "Simulation outputs", "Instrument logs", "Spectra or images", "Peer-reviewed literature"],
    commonIntegrityRisks: ["Missing uncertainty or error detail", "Unclear assumptions", "Insufficient method/instrument detail", "Overstated mechanism claims", "Weak source traceability"],
    commonJournalComplianceConcerns: ["Data availability", "Supplementary methods/data", "Funding", "Competing interests", "Figure/table quality", "AI-use disclosure"],
    reviewerStyleChecks: ["Are assumptions and methods explicit?", "Are results distinguished from interpretation?", "Are uncertainties and limitations visible?"],
    recommendedAuthorWarnings: ["Keep theoretical, modeled, and measured claims distinct.", "Trace mechanism claims to evidence.", "Verify data and supplementary material requirements."]
  },
  {
    id: "social-sciences",
    name: "Social Sciences",
    description: "Sociology, psychology, economics, political science, anthropology, communication, and related empirical or theoretical manuscripts.",
    commonArticleTypes: ["Research article", "Survey study", "Qualitative study", "Mixed-methods paper", "Review article", "Theory paper", "Policy analysis"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Literature review", "Theory", "Methods", "Findings", "Discussion", "Limitations", "Conclusion", "References"],
    commonEvidenceTypes: ["Survey data", "Interview excerpts", "Administrative data", "Observational data", "Statistical models", "Theory literature"],
    commonIntegrityRisks: ["Unsupported causal language", "Insufficient sampling detail", "Unclear construct definitions", "Missing ethics or consent discussion", "Overgeneralized findings"],
    commonJournalComplianceConcerns: ["Ethics/IRB where applicable", "Consent/privacy", "Data availability or access limits", "Funding", "Competing interests", "AI-use disclosure"],
    reviewerStyleChecks: ["Are causal claims justified by design?", "Are sampling and measures transparent?", "Are participant protections and limitations addressed?"],
    recommendedAuthorWarnings: ["Avoid causal claims without design support.", "Document sampling, coding, and measures.", "Protect confidential or sensitive participant information."]
  },
  {
    id: "business-management",
    name: "Business & Management",
    description: "Management, organizations, strategy, entrepreneurship, operations, marketing, finance-adjacent, and business research manuscripts.",
    commonArticleTypes: ["Research article", "Case study", "Conceptual paper", "Review article", "Methods paper", "Managerial implications paper"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Theory or background", "Methods", "Findings", "Discussion", "Implications", "Limitations", "Conclusion", "References"],
    commonEvidenceTypes: ["Case materials", "Survey data", "Operational datasets", "Financial or market data", "Interview evidence", "Theory literature"],
    commonIntegrityRisks: ["Anecdotal claims without evidence", "Overstated managerial implications", "Unclear sample or case selection", "Confidentiality gaps", "Missing limitations"],
    commonJournalComplianceConcerns: ["Data confidentiality", "Ethics/consent where applicable", "Funding", "Competing interests", "Data availability limitations", "AI-use disclosure"],
    reviewerStyleChecks: ["Are recommendations traceable to evidence?", "Is case/sample context clear?", "Are limitations and confidentiality constraints explained?"],
    recommendedAuthorWarnings: ["Do not convert anecdote into broad evidence.", "Separate findings from recommendations.", "Verify any confidential or proprietary data handling."]
  },
  {
    id: "education",
    name: "Education",
    description: "Education research, pedagogy, curriculum, learning sciences, educational technology, assessment, and institutional studies.",
    commonArticleTypes: ["Research article", "Intervention study", "Case study", "Design-based research", "Review article", "Policy paper"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Literature review", "Context", "Methods", "Findings", "Discussion", "Implications", "Limitations", "References"],
    commonEvidenceTypes: ["Assessment data", "Classroom observations", "Interviews", "Survey instruments", "Institutional records", "Learning analytics"],
    commonIntegrityRisks: ["Unsupported learning outcome claims", "Missing context detail", "Insufficient participant protection discussion", "Overgeneralized intervention results", "Unclear instruments"],
    commonJournalComplianceConcerns: ["Ethics/consent where applicable", "Participant privacy", "Data availability/access limits", "Funding", "Competing interests", "AI-use disclosure"],
    reviewerStyleChecks: ["Are learning or intervention claims supported?", "Is educational context sufficiently described?", "Are ethics and privacy considerations addressed?"],
    recommendedAuthorWarnings: ["Avoid generalizing beyond the learning context.", "Verify instruments and outcome measures.", "Protect student or participant privacy."]
  },
  {
    id: "law-policy-governance",
    name: "Law, Policy & Governance",
    description: "Legal scholarship, public policy, governance, regulation, institutional analysis, and normative or empirical policy manuscripts.",
    commonArticleTypes: ["Policy paper", "Legal analysis", "Conceptual paper", "Case study", "Review article", "Empirical policy study"],
    typicalManuscriptSections: ["Abstract", "Introduction", "Context", "Legal or policy framework", "Analysis", "Evidence base", "Recommendations", "Limitations", "Conclusion", "References"],
    commonEvidenceTypes: ["Legal texts", "Policy documents", "Case law", "Administrative records", "Reports", "Peer-reviewed literature"],
    commonIntegrityRisks: ["Unsupported normative claims", "Outdated policy sources", "Unclear jurisdictional scope", "Overstated recommendations", "Missing limitations"],
    commonJournalComplianceConcerns: ["Citation style", "Disclosure statements", "Data/source availability where applicable", "Funding", "Competing interests", "AI-use disclosure"],
    reviewerStyleChecks: ["Is jurisdiction and scope clear?", "Are policy recommendations evidence-linked?", "Are legal or policy sources current and traceable?"],
    recommendedAuthorWarnings: ["Do not imply legal advice.", "Verify current legal and policy sources.", "Separate normative argument from empirical evidence."]
  },
  {
    id: "humanities",
    name: "Humanities",
    description: "History, literature, philosophy, arts, languages, cultural studies, religious studies, and interpretive scholarship.",
    commonArticleTypes: ["Essay", "Research article", "Critical analysis", "Theoretical paper", "Review essay", "Case study"],
    typicalManuscriptSections: ["Introduction", "Context", "Literature or scholarship", "Argument", "Analysis", "Interpretation", "Discussion", "Conclusion", "References or bibliography"],
    commonEvidenceTypes: ["Primary texts", "Archives", "Critical editions", "Historical records", "Images or artifacts", "Interpretive scholarship"],
    commonIntegrityRisks: ["Unclear source provenance", "Overextended interpretation", "Missing edition or translation details", "Insufficient engagement with scholarship", "Weak citation precision"],
    commonJournalComplianceConcerns: ["Reference style", "Permissions where applicable", "Acknowledgements", "Funding", "Competing interests", "AI-use disclosure"],
    reviewerStyleChecks: ["Are interpretive claims grounded in sources?", "Are editions, translations, or archives identified?", "Is the scholarly context adequately represented?"],
    recommendedAuthorWarnings: ["Distinguish source description from interpretation.", "Verify primary-source citations precisely.", "Respect permissions, cultural context, and attribution."]
  }
];

export function getResearchCategoryProfile(categoryNameOrId: string | undefined) {
  return researchCategoryProfiles.find((profile) => profile.id === categoryNameOrId || profile.name === categoryNameOrId) ?? researchCategoryProfiles[0];
}
