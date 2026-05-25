export type PlanId = "free" | "researcher-pro" | "team" | "institution";

export type PlanLimits = {
  projects: number;
  evidenceRowsPerProject: number;
  claimAuditsPerMonth: number;
  sealReportExport: boolean;
  ragRunsPerMonth: number;
  teamCollaboration: boolean;
};

export type SaaSPlan = {
  id: PlanId;
  name: string;
  description: string;
  limits: PlanLimits;
};

export const saasPlans: SaaSPlan[] = [
  {
    id: "free",
    name: "Free",
    description: "Starter manuscript risk checks for individual authors exploring ScholaSeal.",
    limits: {
      projects: 2,
      evidenceRowsPerProject: 25,
      claimAuditsPerMonth: 5,
      sealReportExport: false,
      ragRunsPerMonth: 3,
      teamCollaboration: false
    }
  },
  {
    id: "researcher-pro",
    name: "Researcher Pro",
    description: "Expanded evidence traceability, Claim Audit, and Seal Report workflows for active researchers.",
    limits: {
      projects: 20,
      evidenceRowsPerProject: 500,
      claimAuditsPerMonth: 100,
      sealReportExport: true,
      ragRunsPerMonth: 100,
      teamCollaboration: false
    }
  },
  {
    id: "team",
    name: "Team",
    description: "Shared manuscript assurance workflows for labs, consultancies, and writing groups.",
    limits: {
      projects: 100,
      evidenceRowsPerProject: 2000,
      claimAuditsPerMonth: 500,
      sealReportExport: true,
      ragRunsPerMonth: 500,
      teamCollaboration: true
    }
  },
  {
    id: "institution",
    name: "Institution",
    description: "Configurable limits for universities, publishers, research offices, and enterprise programs.",
    limits: {
      projects: Number.POSITIVE_INFINITY,
      evidenceRowsPerProject: Number.POSITIVE_INFINITY,
      claimAuditsPerMonth: Number.POSITIVE_INFINITY,
      sealReportExport: true,
      ragRunsPerMonth: Number.POSITIVE_INFINITY,
      teamCollaboration: true
    }
  }
];

export const featureGateConstants = {
  maxProjects: "projects",
  maxEvidenceRows: "evidenceRowsPerProject",
  maxClaimAudits: "claimAuditsPerMonth",
  sealReportExport: "sealReportExport",
  maxRagRuns: "ragRunsPerMonth",
  teamCollaboration: "teamCollaboration"
} as const;
