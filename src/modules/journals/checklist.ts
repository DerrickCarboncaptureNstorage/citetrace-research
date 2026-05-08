import type { ChecklistItem, JournalProfile, ManuscriptSection } from "@/modules/core/types";

function sectionHasText(sections: ManuscriptSection[], name: string) {
  return sections.some((section) => section.name === name && section.draftText.trim().length > 0);
}

export function buildJournalChecklist(profile: JournalProfile, sections: ManuscriptSection[]): ChecklistItem[] {
  const items: ChecklistItem[] = [
    {
      id: "abstract",
      requirementName: "Abstract format",
      status: sectionHasText(sections, "Abstract") ? "Needs Review" : "Missing",
      notes: profile.abstractRequirements,
      recommendedAction: "Draft the abstract, then verify format and word count against the journal guide."
    },
    {
      id: "highlights",
      requirementName: "Highlights",
      status: profile.highlightsRequired ? "Missing" : "Complete",
      notes: profile.highlightsRequired ? "Required by this starter profile." : "Not required by this starter profile.",
      recommendedAction: profile.highlightsRequired ? "Add author-approved bullet highlights based only on verified evidence." : "Confirm the current journal guide before submission."
    },
    {
      id: "graphical-abstract",
      requirementName: "Graphical abstract",
      status: profile.graphicalAbstractRequired ? "Missing" : "Complete",
      notes: profile.graphicalAbstractRequired ? "Required by this profile." : "Optional or not required in this starter profile.",
      recommendedAction: "Confirm journal-specific artwork requirements."
    },
    {
      id: "competing-interests",
      requirementName: "Declaration of interest",
      status: sectionHasText(sections, "Declaration of competing interests") ? "Needs Review" : "Missing",
      notes: "Author must verify all competing interest statements.",
      recommendedAction: "Add a complete declaration or a no-conflicts statement if accurate."
    },
    {
      id: "funding",
      requirementName: "Funding statement",
      status: sectionHasText(sections, "Funding statement") ? "Needs Review" : "Missing",
      notes: "Funding information should match grants, contracts, and acknowledgements.",
      recommendedAction: "Add funder names, grant numbers, and author verification."
    },
    {
      id: "data-availability",
      requirementName: "Data availability statement",
      status: sectionHasText(sections, "Data availability statement") ? "Needs Review" : "Missing",
      notes: "Required for transparent review and reproducibility.",
      recommendedAction: "State where data can be accessed or why it cannot be shared."
    },
    {
      id: "ai-disclosure",
      requirementName: "AI-use disclosure",
      status: sectionHasText(sections, "AI-use disclosure") ? "Needs Review" : "Missing",
      notes: "Disclosure must follow the target journal's current policy.",
      recommendedAction: "Describe AI assistance honestly and confirm journal policy before submission."
    },
    {
      id: "references",
      requirementName: "References section",
      status: sectionHasText(sections, "References") ? "Needs Review" : "Missing",
      notes: profile.referenceStyleNotes,
      recommendedAction: "Verify every reference against the original source."
    },
    {
      id: "figures",
      requirementName: "Figure captions",
      status: "Needs Review",
      notes: profile.figureTableRules,
      recommendedAction: "Check captions, permissions, and in-text figure callouts."
    },
    {
      id: "tables",
      requirementName: "Table captions",
      status: "Needs Review",
      notes: profile.figureTableRules,
      recommendedAction: "Check captions, source notes, and in-text table callouts."
    },
    {
      id: "supplementary",
      requirementName: "Supplementary material",
      status: "Needs Review",
      notes: profile.supplementaryMaterialNotes,
      recommendedAction: "Confirm whether supplementary files are required and referenced."
    }
  ];

  if (profile.ethicsStatementRequired) {
    items.push({
      id: "ethics",
      requirementName: "Ethics statement",
      status: "Missing",
      notes: "This starter profile requires an ethics statement.",
      recommendedAction: "Add the applicable ethics approval, exemption, or not-applicable statement."
    });
  }

  return items;
}
