// Enterprise Cybersecurity Audit Mock Data - Aoditers.iccn

export const mockMissions = [
  {
    id: "AUD-2026-BNK-01",
    targetOrg: "Apex Global Custody & Clearing Bank",
    sector: "sector_banking",
    framework: "fw_iso27001",
    leadAuditor: "Dr. Sarah Lin, CISSP",
    leadRole: "admin_pam",
    status: "status_in_progress",
    complianceScore: 78,
    scope: "Core SWIFT Gateways, HSM Clusters, Active Directory Forest.",
    evidenceCount: 14,
    findingsCount: 3,
    criticalGaps: 1,
    createdAt: "2026-09-12",
    dueDate: "2026-10-29", // 3 days remaining! Close to deadline
    description: "ISO/IEC 27001:2022 surveillance audit focusing on Annex A.5, A.8, and A.9 across clearing infrastructure.",
    controls: [
      { id: "A.5.15", name: "Access Control Policy", status: "Compliant", severity: "Low", evidenceId: "EVD-001" },
      { id: "A.8.11", name: "Data Masking & Sanitization", status: "Compliant", severity: "Low", evidenceId: "EVD-002" },
      { id: "A.8.24", name: "Use of Cryptography & Key Management", status: "Non-Compliant", severity: "Critical", finding: "Hardware Security Module (HSM) master key backup stored on unencrypted dual-custody flash media.", evidenceId: "EVD-003" },
      { id: "A.9.2", name: "Privileged Access Management", status: "Non-Compliant", severity: "Major", finding: "Two domain admin accounts bypassed mandatory hardware MFA during break-glass test.", evidenceId: "EVD-004" },
      { id: "A.8.7", name: "Protection Against Malware & EDR", status: "Compliant", severity: "Low", evidenceId: "EVD-005" }
    ],
    evidence: [
      { id: "EVD-001", name: "AD_Domain_Architecture_Tier0.pdf", hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", size: "4.2 MB", classification: "classified_restricted", uploadedAt: "2026-10-14" },
      { id: "EVD-002", name: "HSM_Dual_Key_Ceremony_Log.json", hash: "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb", size: "128 KB", classification: "classified_secret", uploadedAt: "2026-10-18" },
      { id: "EVD-003", name: "SWIFT_CSP_Mandatory_Controls_v2026.xlsx", hash: "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce", size: "1.8 MB", classification: "classified_confidential", uploadedAt: "2026-10-21" },
      { id: "EVD-004", name: "SIEM_Audit_Trail_Dump.csv", hash: "8f434346648f6b96df89dda901c5176b10e6d0ceec3e4a5cc23718b52b2745a5", size: "15.4 MB", classification: "classified_restricted", uploadedAt: "2026-10-24" }
    ]
  },
  {
    id: "AUD-2026-NIS2-04",
    targetOrg: "EuroGrid Transmission Operator (TSO)",
    sector: "sector_critical_infra",
    framework: "fw_nis2",
    leadAuditor: "Alexandre Dupont, CISA",
    leadRole: "auditor_lead",
    status: "status_under_review",
    complianceScore: 64,
    scope: "SCADA Operational Technology (OT) Network, Substation RTU telemetry, and DMZ Air-Gap verification.",
    evidenceCount: 22,
    findingsCount: 5,
    criticalGaps: 2,
    createdAt: "2026-08-01",
    dueDate: "2026-11-25",
    description: "Mandatory NIS2 Directive Article 21 compliance review for Essential Entity in Energy sector.",
    controls: [
      { id: "ART.21.2.a", name: "Risk Analysis & Information System Security", status: "Compliant", severity: "Low", evidenceId: "EVD-010" },
      { id: "ART.21.2.b", name: "Incident Handling & CSIRT Notification (24h)", status: "Non-Compliant", severity: "Critical", finding: "No automated CSIRT notification playbook configured for OT telemetry disruptions.", evidenceId: "EVD-011" },
      { id: "ART.21.2.d", name: "Supply Chain Security & Vendor Audits", status: "Non-Compliant", severity: "Major", finding: "Third-party vendor VPN lacks granular micro-segmentation into SCADA zone.", evidenceId: "EVD-012" },
      { id: "ART.21.2.g", name: "Cryptography & Quantum-Safe Readiness", status: "Compliant", severity: "Low", evidenceId: "EVD-013" }
    ],
    evidence: [
      { id: "EVD-010", name: "SCADA_OT_Network_Segmentation_Diagram.pdf", hash: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9", size: "8.1 MB", classification: "classified_secret", uploadedAt: "2026-09-20" },
      { id: "EVD-011", name: "Substation_Firmware_Integrity_Report.log", hash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8", size: "450 KB", classification: "classified_restricted", uploadedAt: "2026-10-02" }
    ]
  },
  {
    id: "AUD-2026-MED-09",
    targetOrg: "St. Jude Metropolitan Health System",
    sector: "sector_healthcare",
    framework: "fw_iso27001",
    leadAuditor: "Elena Rostova, CISM",
    leadRole: "auditor_lead",
    status: "status_in_progress",
    complianceScore: 82,
    scope: "Electronic Health Records (EHR) Cloud Database and PACS Medical Imaging Servers.",
    evidenceCount: 18,
    findingsCount: 2,
    criticalGaps: 0,
    createdAt: "2026-09-01",
    dueDate: "2026-10-28", // 2 days remaining! Close to deadline
    description: "Surveillance assessment for HIPAA & ISO 27001:2022 compatibility on cloud-hosted patient healthcare telemetry.",
    controls: [
      { id: "A.5.24", name: "Incident Management Planning", status: "Compliant", severity: "Low", evidenceId: "EVD-020" },
      { id: "A.8.12", name: "Data Leakage Prevention (DLP)", status: "Compliant", severity: "Low", evidenceId: "EVD-021" },
      { id: "A.8.20", name: "Network Security & Medical Isolation", status: "Non-Compliant", severity: "Medium", finding: "VLAN 404 containing medical infusion pumps exposes broadcast DNS to administrative workstations.", evidenceId: "EVD-022" }
    ],
    evidence: [
      { id: "EVD-020", name: "EHR_Database_Key_Rotation_Audit.json", hash: "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b", size: "320 KB", classification: "classified_confidential", uploadedAt: "2026-10-11" }
    ]
  },
  {
    id: "AUD-2026-PCI-03",
    targetOrg: "PayPulse FinTech Gateway SA",
    sector: "sector_fintech",
    framework: "fw_pci_dss",
    leadAuditor: "Marc Vasseur, QSA",
    leadRole: "auditor_staff",
    status: "status_completed", // Completed / Done mission
    complianceScore: 96,
    scope: "Cardholder Data Environment (CDE), Tokenization Engine, Cloud HSM cluster.",
    evidenceCount: 35,
    findingsCount: 1,
    criticalGaps: 0,
    createdAt: "2026-07-15",
    dueDate: "2026-10-20",
    description: "PCI-DSS v4.0 Full Report on Compliance (ROC) for Level 1 Service Provider handling > 20M transactions.",
    controls: [
      { id: "REQ.3.4", name: "Render PAN Unreadable Anywhere Stored", status: "Compliant", severity: "Low", evidenceId: "EVD-030" },
      { id: "REQ.7.2", name: "Restrict Access to Cardholder Data", status: "Compliant", severity: "Low", evidenceId: "EVD-031" },
      { id: "REQ.10.4", name: "Audit Trail Integrity & Time Sync", status: "Compliant", severity: "Low", evidenceId: "EVD-032" }
    ],
    evidence: [
      { id: "EVD-030", name: "PCI_v4_Penetration_Test_Executive_Summary.pdf", hash: "d4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35", size: "6.5 MB", classification: "classified_restricted", uploadedAt: "2026-09-28" }
    ]
  },
  {
    id: "AUD-2026-DORA-02",
    targetOrg: "Banque Federale du Luxembourg",
    sector: "sector_banking",
    framework: "fw_dora",
    leadAuditor: "Dr. Sarah Lin, CISSP",
    leadRole: "admin_pam",
    status: "status_draft",
    complianceScore: 52,
    scope: "ICT Third-Party Risk Management, Threat-Led Penetration Testing (TLPT), Real-Time Banking Failover.",
    evidenceCount: 8,
    findingsCount: 6,
    criticalGaps: 3,
    createdAt: "2026-10-15",
    dueDate: "2027-01-20",
    description: "Initial DORA readiness audit assessing digital operational resilience and ICT cloud contracts.",
    controls: [
      { id: "DORA.ART.6", name: "ICT Risk Management Framework", status: "Compliant", severity: "Low", evidenceId: "EVD-040" },
      { id: "DORA.ART.26", name: "Threat-Led Penetration Testing", status: "Non-Compliant", severity: "Critical", finding: "No accredited Red Team TLPT performed in the past 24 months for critical payment systems.", evidenceId: "EVD-041" }
    ],
    evidence: [
      { id: "EVD-040", name: "Hyperscaler_Cloud_Exit_Strategy_v3.pdf", hash: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a", size: "3.4 MB", classification: "classified_restricted", uploadedAt: "2026-10-22" }
    ]
  }
];

export const mockFieldNotes = [
  {
    id: "NOTE-101",
    missionId: "AUD-2026-BNK-01",
    title: "HSM Hardware Key Custody On-Site Verification",
    author: "Dr. Sarah Lin",
    date: "2026-10-24 14:15",
    tags: ["#AccessControl", "#Encryption", "#PAM_Violation"],
    content: "Inspected physical safe in Datacenter Rack 14B. Vault log indicates that on 2026-10-12, HSM quorum smartcards were checked out without dual-custodian biometric entry log. Confirmed smartcard PIN envelope was opened during off-hours maintenance without security observer present."
  },
  {
    id: "NOTE-102",
    missionId: "AUD-2026-NIS2-04",
    title: "Substation RTU Serial Gateway Inspection",
    author: "Alexandre Dupont",
    date: "2026-10-22 11:30",
    tags: ["#NetworkSegmentation", "#NIS2_Article21", "#BackupVerification"],
    content: "SCADA engineering workstation connected via untrusted vendor jump host. TCP port 502 exposed to subnet 192.168.10.0/24 without TLS encapsulation. Advised TSO lead to isolate RTU gateway immediately."
  },
  {
    id: "NOTE-103",
    missionId: "AUD-2026-PCI-03",
    title: "Tokenization Cluster Key Rotation Timing",
    author: "Marc Vasseur",
    date: "2026-09-18 16:45",
    tags: ["#Encryption", "#AccessControl"],
    content: "Checked automated 90-day rotation logs for card tokenization keys. Cryptographic operations show zero plaintext exposure. All access restricted to dedicated token engine service roles."
  }
];

export const mockSavedBaselines = [
  {
    id: "BASE-ISO-27001",
    name: "ISO/IEC 27001:2022 Control Matrix",
    category: "Standard Baselines",
    description: "Complete 93 information security controls structured into Organizational, People, Physical, and Technological domains.",
    framework: "ISO/IEC 27001:2022",
    itemsCount: 93,
    updatedAt: "2026-09-01"
  },
  {
    id: "BASE-NIS2-ART21",
    name: "NIS2 Directive Article 21 Security Measures",
    category: "Standard Baselines",
    description: "Ten mandatory baseline measures: risk policies, incident handling, business continuity, supply chain security, and multi-factor authentication.",
    framework: "NIS2 Directive",
    itemsCount: 10,
    updatedAt: "2026-08-15"
  },
  {
    id: "PROMPT-GAP-DISCOVERY",
    name: "AI Prompt: Compliance Gap Discovery",
    category: "AI Prompts",
    description: "Prompt to extract forgotten controls from multi-cloud financial architectures.",
    promptText: "Analyze target architecture against ISO/IEC 27001:2022 Annex A.9 and NIS2 Article 21. Identify any missing dual-custody controls, privilege bypass vectors, or unencrypted persistent volumes.",
    updatedAt: "2026-10-10"
  },
  {
    id: "PROMPT-EVIDENCE-VALIDATOR",
    name: "AI Prompt: Evidence Completeness Audit",
    category: "AI Prompts",
    description: "Validates uploaded evidence files against audit checklist criteria and highlights missing corroborating artifacts.",
    promptText: "Given the list of uploaded evidence artifacts and their checksums, determine if independent corroboration exists for administrative privilege changes and backup restoration drill logs.",
    updatedAt: "2026-10-18"
  }
];

export const mockMessages = [
  {
    id: "MSG-8801",
    missionId: "AUD-2026-BNK-01",
    author: "Dr. Sarah Lin (Lead Auditor)",
    role: "auditor_lead",
    timestamp: "2026-10-25 10:14:22",
    sealHash: "a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0",
    content: "Team, I have flagged non-conformity A.8.24 regarding the HSM key ceremony. Apex Bank CISO agreed to provide updated dual-custody video verification by end of week."
  },
  {
    id: "MSG-8802",
    missionId: "AUD-2026-BNK-01",
    author: "Marc Vasseur (Staff Auditor)",
    role: "auditor_staff",
    timestamp: "2026-10-25 11:05:40",
    sealHash: "f0e1d2c3b4a59876543210fedcba9876543210fedcba9876543210fedcba9876",
    content: "Uploaded SIEM audit trail dump (EVD-004). SHA-256 integrity hash matches the offsite cold storage checksum."
  },
  {
    id: "MSG-8803",
    missionId: "AUD-2026-BNK-01",
    author: "Security Administrator",
    role: "admin_pam",
    timestamp: "2026-10-25 11:30:15",
    sealHash: "3a4b5c6d7e8f901234567890abcdef1234567890abcdef1234567890abcdef12",
    content: "Emergency token elevation approved for break-glass credential review in Tier-0 domain. Session recorded under audit ID sess-9941."
  }
];

export const mockNotifications = [
  {
    id: "NOTIF-01",
    title: "Mission Approaching Deadline",
    message: "Mission AUD-2026-BNK-01 (Apex Global Custody) is due in 3 days (2026-10-29).",
    severity: "severity_critical",
    timestamp: "10 minutes ago",
    read: false,
    type: "deadline",
    missionId: "AUD-2026-BNK-01"
  },
  {
    id: "NOTIF-02",
    title: "AI Compliance Gap Detected",
    message: "Audit Assistant detected missing supply chain boundary controls in Mission AUD-2026-NIS2-04 (EuroGrid).",
    severity: "severity_warning",
    timestamp: "35 minutes ago",
    read: false,
    type: "ai",
    missionId: "AUD-2026-NIS2-04"
  },
  {
    id: "NOTIF-03",
    title: "Mission Status Updated to Under Review",
    message: "Mission AUD-2026-NIS2-04 was transitioned to 'Under Review' by Alexandre Dupont.",
    severity: "severity_info",
    timestamp: "2 hours ago",
    read: true,
    type: "mission",
    missionId: "AUD-2026-NIS2-04"
  },
  {
    id: "NOTIF-04",
    title: "Evidence SHA-256 Checksum Verified",
    message: "Cryptographic hash verified for SWIFT_CSP_Mandatory_Controls_v2026.xlsx in Apex Bank audit.",
    severity: "severity_info",
    timestamp: "5 hours ago",
    read: true,
    type: "evidence",
    missionId: "AUD-2026-BNK-01"
  }
];
