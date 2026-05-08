import type { JournalProfile } from "@/modules/core/types";

export const journalProfiles: JournalProfile[] = [
  {
    id: "elsevier-style",
    name: "Elsevier-style journal",
    publisherStyle: "Elsevier",
    recommendedStructure: ["Title", "Abstract", "Highlights", "Keywords", "Introduction", "Methods", "Results", "Discussion", "Conclusion", "References"],
    abstractRequirements: "Structured or concise unstructured abstract depending on journal guide. Verify word count and headings.",
    highlightsRequired: true,
    graphicalAbstractRequired: false,
    competingInterestsRequired: true,
    fundingStatementRequired: true,
    dataAvailabilityRequired: true,
    aiUseDisclosureRequired: true,
    referenceStyleNotes: "Use the target journal guide for numbered or author-date style. Verify every DOI and bibliographic field.",
    figureTableRules: "Number figures and tables sequentially, include standalone captions, and confirm resolution requirements.",
    ethicsStatementRequired: false,
    supplementaryMaterialNotes: "Supplementary files should be cited in text and named consistently."
  },
  {
    id: "springer-nature-style",
    name: "Springer Nature-style journal",
    publisherStyle: "Springer Nature",
    recommendedStructure: ["Title", "Abstract", "Keywords", "Introduction", "Methods", "Results", "Discussion", "Data availability", "Declarations", "References"],
    abstractRequirements: "Confirm journal-specific word count, structured abstract needs, and abbreviation rules.",
    highlightsRequired: false,
    graphicalAbstractRequired: false,
    competingInterestsRequired: true,
    fundingStatementRequired: true,
    dataAvailabilityRequired: true,
    aiUseDisclosureRequired: true,
    referenceStyleNotes: "Follow journal style exactly and verify references against original sources.",
    figureTableRules: "Figures and tables need clear captions, source attribution when applicable, and journal-compliant file formats.",
    ethicsStatementRequired: true,
    supplementaryMaterialNotes: "Supplementary information should be described in the submission package and referenced in the manuscript."
  },
  {
    id: "generic-academic",
    name: "Generic academic journal",
    publisherStyle: "Generic",
    recommendedStructure: ["Title", "Abstract", "Introduction", "Background", "Methods", "Results", "Discussion", "Conclusion", "References"],
    abstractRequirements: "Provide a concise abstract aligned to the target journal's word count and article type.",
    highlightsRequired: false,
    graphicalAbstractRequired: false,
    competingInterestsRequired: true,
    fundingStatementRequired: true,
    dataAvailabilityRequired: true,
    aiUseDisclosureRequired: true,
    referenceStyleNotes: "Use a consistent style and check the final guide before submission.",
    figureTableRules: "Use numbered captions and ensure permissions or attribution are documented.",
    ethicsStatementRequired: false,
    supplementaryMaterialNotes: "Include supplementary material only when it supports reproducibility or evidence review."
  }
];

export function getJournalProfile(profileId: string) {
  return journalProfiles.find((profile) => profile.id === profileId) ?? journalProfiles[2];
}
