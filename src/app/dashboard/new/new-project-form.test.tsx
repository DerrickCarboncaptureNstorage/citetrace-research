import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { journalDatabaseRecords } from "@/modules/journals/database";
import { NewProjectForm } from "./new-project-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() })
}));

vi.mock("@/modules/persistence/actions", () => ({
  createProjectAction: vi.fn()
}));

describe("NewProjectForm journal selector", () => {
  it("loads journal database records when provided", () => {
    render(<NewProjectForm journalRecords={journalDatabaseRecords} />);

    expect(screen.getByText(/Elsevier - Elsevier publisher-level journal requirements/)).toBeInTheDocument();
    expect(screen.getByText(/Journal rules require author confirmation against the current journal guide before submission/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Research Category/)).toBeInTheDocument();
  });

  it("falls back safely when no journal database records are provided", () => {
    render(<NewProjectForm journalRecords={[]} journalNotice="Showing safe starter records." />);

    expect(screen.getByText("Generic academic journal")).toBeInTheDocument();
    expect(screen.getByText("Manual journal entry")).toBeInTheDocument();
    expect(screen.getByText("Showing safe starter records.")).toBeInTheDocument();
  });
});
