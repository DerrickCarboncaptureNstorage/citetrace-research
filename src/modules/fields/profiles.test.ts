import { describe, expect, it } from "vitest";
import { getResearchFieldProfile, researchFieldProfiles } from "./profiles";

describe("research field profiles", () => {
  it("includes broad starter profiles across disciplines", () => {
    expect(researchFieldProfiles.map((profile) => profile.name)).toEqual([
      "Generic Academic Research",
      "STEM / Engineering",
      "Medical / Health Sciences",
      "Social Sciences",
      "Environmental Science",
      "Business / Management",
      "Computer Science / AI",
      "Humanities",
      "Geoscience / Earth Sciences"
    ]);
  });

  it("defines required guidance arrays for each profile", () => {
    for (const profile of researchFieldProfiles) {
      expect(profile.expectedEvidenceTypes.length).toBeGreaterThan(0);
      expect(profile.commonManuscriptRisks.length).toBeGreaterThan(0);
      expect(profile.reproducibilityChecks.length).toBeGreaterThan(0);
      expect(profile.ethicsComplianceConsiderations.length).toBeGreaterThan(0);
      expect(profile.recommendedManuscriptStructureNotes.length).toBeGreaterThan(0);
      expect(profile.fieldSpecificIntegrityChecks.length).toBeGreaterThan(0);
    }
  });

  it("keeps geoscience as an example profile without making it the default", () => {
    expect(getResearchFieldProfile("missing").name).toBe("Generic Academic Research");
    expect(getResearchFieldProfile("Geoscience / Earth Sciences").recommendedManuscriptStructureNotes.join(" ")).toContain("CCUS");
  });
});
