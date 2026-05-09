import type { AgentResult } from "@/modules/core/types";
import { runDraftingAgent } from "@/modules/drafting/drafting-agent";
import { runEvidenceAgent } from "./evidence-agent";
import { runJournalComplianceAgent } from "./journal-compliance-agent";

const mvpMessage = "Not implemented in MVP. Requires RAG/LLM integration.";

export interface ResearchAgent<TInput, TOutput> {
  name: string;
  run(input: TInput): Promise<AgentResult<TOutput>>;
}

class MvpAgent<TInput, TOutput> implements ResearchAgent<TInput, TOutput> {
  constructor(public name: string) {}

  async run(input: TInput): Promise<AgentResult<TOutput>> {
    void input;
    return {
      agentName: this.name,
      status: "not_implemented",
      message: mvpMessage,
      data: null
    };
  }
}

export const LiteratureAgent = new MvpAgent<unknown, unknown>("LiteratureAgent");
export const EvidenceAgent = { name: "EvidenceAgent", run: runEvidenceAgent };
export const DraftingAgent = { name: "DraftingAgent", run: runDraftingAgent };
export const IntegrityAgent = new MvpAgent<unknown, unknown>("IntegrityAgent");
export const JournalComplianceAgent = { name: "JournalComplianceAgent", run: runJournalComplianceAgent };
