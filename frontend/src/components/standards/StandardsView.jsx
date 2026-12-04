import React, { useEffect, useState } from 'react';
import { BookOpenCheck, ExternalLink, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const standards = [
  {
    id: 'fw_iso27001',
    name: 'ISO/IEC 27001:2022',
    description: 'Information security management systems and Annex A security controls.',
    source: 'https://www.iso.org/standard/27001',
    checks: [
      'Confirm the information security scope, risk assessment, and treatment plan are approved and current.',
      'Verify access rights are approved, reviewed periodically, and removed when no longer needed (A.5.15, A.5.18).',
      'Inspect authentication controls and privileged access safeguards (A.5.17, A.8.2, A.8.5).',
      'Review vulnerability management, configuration management, and technical change evidence (A.8.8, A.8.9, A.8.32).',
      'Sample logs and monitoring alerts, including retention and follow-up evidence (A.8.15, A.8.16).',
      'Verify backup restoration tests, incident response exercises, and corrective actions (A.8.13, A.5.24-A.5.27).',
      'Confirm sensitive information and access keys are protected during storage, use, and recovery (A.8.24).',
      'Select recent joiner, mover, and leaver cases; compare approvals with access granted and removed.',
      'Test a sample of administrator accounts for named ownership, separate daily-use access, and periodic review.',
      'Follow one security alert from detection through investigation, owner assignment, and documented closure.',
      'Choose a critical service and verify its recovery objective against a recent restoration test.',
      'Review one supplier with access to sensitive systems and check approval, scope, expiry, and review evidence.'
    ]
  },
  {
    id: 'fw_nis2',
    name: 'NIS2 Directive',
    description: 'Cybersecurity risk-management measures and incident reporting for covered entities.',
    source: 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj',
    checks: [
      'Confirm management approval and oversight of cybersecurity risk-management measures (Article 20).',
      'Review risk analysis, incident handling, business continuity, and crisis-management evidence (Article 21).',
      'Inspect supply-chain security and supplier risk reviews (Article 21).',
      'Verify vulnerability handling, access control, asset management, and cryptography measures (Article 21).',
      'Trace a reported incident through classification, escalation, and required notification timelines (Article 23).',
      'Confirm staff awareness and security training records (Article 21).',
      'Choose a significant incident and verify who classified it, when it was escalated, and how deadlines were met.',
      'Sample supplier access and confirm it is limited to the agreed service, reviewed, and removed at contract end.',
      'Review recovery plans for essential services and confirm a recent exercise recorded actions and owners.',
      'Check that management has reviewed the risk measures and followed up on overdue actions.',
      'Trace a vulnerability from discovery to prioritization, remediation, and confirmation that the fix worked.'
    ]
  },
  {
    id: 'fw_pci_dss',
    name: 'PCI DSS v4.0.1',
    description: 'Security requirements for environments that store, process, or transmit payment card data.',
    source: 'https://www.pcisecuritystandards.org/document_library/',
    checks: [
      'Confirm the cardholder data environment scope and network boundaries are current.',
      'Inspect network security controls and secure configurations (Requirements 1-2).',
      'Verify account data protection and cryptographic key-management procedures (Requirements 3-4).',
      'Review vulnerability management, malware protection, and secure development evidence (Requirements 5-6).',
      'Sample access approvals, least-privilege assignments, and authentication records (Requirements 7-8).',
      'Inspect audit-log monitoring, retention, and security testing evidence (Requirements 10, 11).',
      'Select a sample of accounts and confirm each has an individual owner, approved access, and only required permissions.',
      'Test removal of access for recent departures and role changes against documented timelines.',
      'Verify access to cardholder data is reviewed by its owner and supported by a current business need.',
      'Follow one security alert through triage, investigation, escalation, and closure.',
      'Review the latest security test findings and confirm high-priority items were corrected and retested.'
    ]
  },
  {
    id: 'fw_dora',
    name: 'DORA',
    description: 'Digital operational resilience requirements for financial entities.',
    source: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
    checks: [
      'Review ICT risk-management governance, roles, and the current risk framework (Articles 5-6).',
      'Sample ICT asset inventory, protection, detection, response, and recovery evidence (Articles 8-12).',
      'Trace a significant ICT incident through classification, escalation, and reporting (Articles 17-19).',
      'Inspect digital operational resilience testing plans and remediation of findings (Articles 24-27).',
      'Review ICT third-party registers, due diligence, contractual controls, and exit plans (Articles 28-30).',
      'Choose a critical service and trace its dependencies, recovery objectives, and tested fallback arrangements.',
      'Sample a significant incident and verify escalation, impact assessment, reporting, and lessons learned.',
      'Review open resilience-test findings and confirm owners, due dates, and evidence of retesting.',
      'Check a critical provider’s service review, unresolved issues, and documented exit or substitution plan.',
      'Confirm the ICT risk framework has an accountable owner, management review, and tracked improvement actions.'
    ]
  }
];

export const StandardsView = ({ missions, activeMissionId, initialStandard, onStandardSelected }) => {
  const { t } = useLanguage();
  const activeMission = missions.find((mission) => mission.id === activeMissionId);
  const defaultStandard = standards.some((standard) => standard.id === activeMission?.framework)
    ? activeMission.framework
    : 'fw_iso27001';
  const [selectedStandard, setSelectedStandard] = useState(
    standards.some((standard) => standard.id === initialStandard) ? initialStandard : defaultStandard
  );
  const [checkedItems, setCheckedItems] = useState(() =>
    JSON.parse(localStorage.getItem('aegis_standard_checklist') || '{}')
  );
  const standard = standards.find((item) => item.id === selectedStandard) || standards[0];
  const checksForStandard = checkedItems[selectedStandard] || [];

  useEffect(() => {
    localStorage.setItem('aegis_standard_checklist', JSON.stringify(checkedItems));
  }, [checkedItems]);

  useEffect(() => {
    if (standards.some((item) => item.id === initialStandard)) {
      setSelectedStandard(initialStandard);
      onStandardSelected?.();
    }
  }, [initialStandard]);

  const toggleCheck = (index) => {
    setCheckedItems((previous) => {
      const current = previous[selectedStandard] || [];
      return {
        ...previous,
        [selectedStandard]: current.includes(index)
          ? current.filter((item) => item !== index)
          : [...current, index]
      };
    });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          <BookOpenCheck className="h-5 w-5 text-[#212F52] dark:text-[#BBE7FC]" />
          Standards &amp; Security Checks
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Reference documents and suggested verification tasks. Confirm requirements against the official publication.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#212F52]">
        <label htmlFor="standard-select" className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
          Framework
        </label>
        <select
          id="standard-select"
          value={selectedStandard}
          onChange={(event) => setSelectedStandard(event.target.value)}
          className="w-full max-w-lg rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
        >
          {standards.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{standard.name}</h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-300">{standard.description}</p>
          </div>
          <a
            href={standard.source}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#212F52] hover:underline dark:text-[#BBE7FC]"
          >
            Official reference <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        {activeMission && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Current mission: {activeMission.id} · {activeMission.targetOrg} · {t(activeMission.framework)}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#212F52]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Suggested verification tasks
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {checksForStandard.length} / {standard.checks.length} checked
          </span>
        </div>
        <ul className="space-y-3">
          {standard.checks.map((check, index) => {
            const checked = checksForStandard.includes(index);
            return (
              <li key={check}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-100 p-3 text-sm text-slate-700 hover:bg-slate-50 dark:border-[#2E3F6E] dark:text-slate-200 dark:hover:bg-[#161F36]">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCheck(index)}
                    className="mt-0.5 h-4 w-4 accent-[#61AFEF]"
                  />
                  <span className={checked ? 'line-through opacity-60' : ''}>{check}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
