import { describe, expect, it } from "vitest";
import { CrossrefJournalMetadataProvider, getJournalRecord, journalDatabaseRecords, journalRecordToProfile, searchJournalRecords } from "./database";

describe("journal database foundation", () => {
  it("contains major publisher starter records that require author confirmation", () => {
    expect(journalDatabaseRecords.length).toBeGreaterThanOrEqual(11);
    expect(journalDatabaseRecords.map((record) => record.publisherName)).toContain("Elsevier");
    expect(journalDatabaseRecords.every((record) => record.needsAuthorConfirmation)).toBe(true);
    expect(journalDatabaseRecords.every((record) => record.requirements.every((requirement) => requirement.sourceUrl && requirement.lastCheckedDate && requirement.verificationStatus === "Needs Author Confirmation"))).toBe(true);
  });

  it("searches publisher and discipline metadata deterministically", () => {
    expect(searchJournalRecords("ieee")[0]?.publisherName).toBe("IEEE");
    expect(searchJournalRecords("computer science").some((record) => record.publisherName === "ACM")).toBe(true);
  });

  it("maps selected journal records to compliance profiles without claiming current rules", () => {
    const record = getJournalRecord(journalDatabaseRecords[0].id);
    expect(record).toBeDefined();
    const profile = journalRecordToProfile(record!);
    expect(profile.name).toBe(record!.name);
    expect(profile.abstractRequirements).toContain("Needs author confirmation before submission");
    expect(profile.aiUseDisclosureRequired).toBe(true);
  });

  it("keeps public metadata provider lookup safely not configured in the MVP", async () => {
    const result = await new CrossrefJournalMetadataProvider().lookup({ query: "Nature" });
    expect(result.status).toBe("not_configured");
    expect(result.message).toContain("Requires API/network integration");
    expect(result.records).toEqual([]);
  });
});
