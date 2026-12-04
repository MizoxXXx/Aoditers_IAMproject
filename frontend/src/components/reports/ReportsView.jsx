import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  FileText, 
  Sparkles, 
  Download, 
  Printer, 
  Copy, 
  Check, 
  Layers, 
  ShieldCheck
} from 'lucide-react';

export const ReportsView = ({ missions, activeMissionId, setMissions, onOpenMissionDetails }) => {
  const { currentRole, user } = useAuth();
  const { t } = useLanguage();

  const [selectedMissionId, setSelectedMissionId] = useState(activeMissionId || missions[0]?.id);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [auditorNotes, setAuditorNotes] = useState('');
  const [saveError, setSaveError] = useState('');
  const reportRef = useRef(null);

  const mission = missions.find(m => m.id === selectedMissionId) || missions[0];
  const createExecutiveSummary = (selectedMission) =>
    `This report summarizes the information security assessment of ${selectedMission.targetOrg} against ${t(selectedMission.framework)}. The evaluated scope includes ${selectedMission.scope}. The current assessment score is ${selectedMission.complianceScore}%, based on ${selectedMission.evidenceCount} evidence artifacts and ${selectedMission.controls?.filter(c => c.status === 'Non-Compliant').length || 1} identified deficiencies.`;

  const loadDraft = (missionId) => {
    try {
      return JSON.parse(localStorage.getItem(`aegis_report_draft_${missionId}`) || '{}');
    } catch (error) {
      console.error(`Unable to restore report draft for ${missionId}:`, error);
      return {};
    }
  };
  const [executiveSummary, setExecutiveSummary] = useState(
    () => loadDraft(mission.id).executiveSummary || createExecutiveSummary(mission)
  );

  useEffect(() => {
    const draft = loadDraft(mission.id);
    setExecutiveSummary(draft.executiveSummary || mission.reportDraft?.executiveSummary || createExecutiveSummary(mission));
    setAuditorNotes(draft.auditorNotes || mission.reportDraft?.auditorNotes || '');
    setIsEditing(false);
    setSaveError('');
  }, [mission.id]);

  useEffect(() => {
    if (missions.some((item) => item.id === activeMissionId)) {
      setSelectedMissionId(activeMissionId);
    }
  }, [activeMissionId, missions]);

  const handleGenerateAiSummary = () => {
    setIsAiGenerating(true);
    setTimeout(() => {
      setExecutiveSummary(
        `SECURITY ASSESSMENT SUMMARY (${mission.id} - ${mission.targetOrg}):\n\n` +
        `The assessment identified ${mission.criticalGaps || 1} critical security gaps. Review the evidence and control owners before accepting any conclusion.\n\n` +
        `RECOMMENDATIONS:\n` +
        `1. Review privileged access approvals and authentication safeguards (ISO/IEC 27001:2022 A.5.15, A.8.2, A.8.5).\n` +
        `2. Confirm backup restoration evidence and vulnerability remediation (A.8.8, A.8.13).\n` +
        `3. Verify that sensitive information and access keys are properly protected (A.8.24).`
      );
      setIsAiGenerating(false);
    }, 1000);
  };

  const generateMarkdownContent = () => {
    return `# SECURITY AUDIT REPORT: ${t(mission.framework).toUpperCase()}
**Mission Identifier:** ${mission.id}
**Target Organization:** ${mission.targetOrg}
**Sector:** ${t(mission.sector)}
**Security Standard:** ${t(mission.framework)}
**Lead Auditor:** ${mission.leadAuditor} (${currentRole.name})
**Evaluation Date:** ${new Date().toISOString().split('T')[0]}
**Assessment Score:** ${mission.complianceScore}%

---

## 1. Executive Summary
${executiveSummary}

---

## 2. Audit Scope & Target Infrastructure
${mission.scope}

---

## 3. Verified Controls & Compliance Checklist
${mission.controls?.map(c => `- **[${c.status}]** \`${c.id}\` - ${c.name}${c.finding ? `\n  - *Deficiency:* ${c.finding}` : ''}`).join('\n') || 'No controls logged.'}

---

## 4. Evidence Reviewed
${mission.evidence?.map(e => `- ${e.name} (${e.size})`).join('\n') || 'No evidence uploaded.'}

---

## 5. Attestation & Signatures
- **Lead Auditor:** ${user.fullName} (${currentRole.name})
- **Assessment date:** ${new Date().toISOString().split('T')[0]}

## Auditor Notes
${auditorNotes || 'No additional notes.'}
`;
  };

  const handleCopyReport = async () => {
    const report = reportRef.current;
    if (!report) return;
    const visibleReport = report.cloneNode(true);
    visibleReport.querySelectorAll('svg, img, [aria-hidden="true"], .no-print, .no-copy').forEach((element) => element.remove());
    const copyContainer = document.createElement('div');
    copyContainer.style.position = 'fixed';
    copyContainer.style.left = '-10000px';
    copyContainer.style.top = '0';
    copyContainer.style.width = `${report.offsetWidth}px`;
    copyContainer.appendChild(visibleReport);
    document.body.appendChild(copyContainer);
    const text = visibleReport.innerText.trim();
    copyContainer.remove();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Unable to copy the report:', error);
      setSaveError('The report could not be copied. Check your browser clipboard permissions.');
    }
  };

  const handleSaveDraft = () => {
    const draft = { executiveSummary, auditorNotes };
    try {
      localStorage.setItem(`aegis_report_draft_${mission.id}`, JSON.stringify(draft));
      setMissions((previous) => previous.map((item) =>
        item.id === mission.id ? { ...item, reportDraft: draft } : item
      ));
      setIsEditing(false);
      setSaveError('');
    } catch (error) {
      console.error(`Unable to save report draft for ${mission.id}:`, error);
      setSaveError('Your changes could not be saved in this browser. Please copy them before leaving.');
    }
  };

  const handleCancelEdit = () => {
    const draft = loadDraft(mission.id);
    setExecutiveSummary(draft.executiveSummary || mission.reportDraft?.executiveSummary || createExecutiveSummary(mission));
    setAuditorNotes(draft.auditorNotes || mission.reportDraft?.auditorNotes || '');
    setIsEditing(false);
    setSaveError('');
  };

  const handleDownloadMarkdown = () => {
    const element = document.createElement("a");
    const file = new Blob([generateMarkdownContent()], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${mission.id}_${mission.framework.replace(/^fw_/, '').toUpperCase()}_Security_Audit_Report.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <FileText className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('reports_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('reports_subtitle')}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => onOpenMissionDetails?.(mission.id)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#212F52] hover:bg-slate-50 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 shadow-subtle transition-all"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Mission details</span>
          </button>
          <button
            type="button"
            onClick={handleCopyReport}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] hover:bg-slate-50 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 shadow-subtle transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy report text'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] hover:bg-slate-50 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 shadow-subtle transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('export_markdown')}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-1.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] text-xs font-semibold hover:opacity-90 flex items-center space-x-1.5 shadow-subtle transition-opacity"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('print_report')}</span>
          </button>
        </div>
      </div>

      {/* Generator Configuration Card */}
      <div className="no-print p-4 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle text-xs">
        <div>
          <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
            Target Audit Mission:
          </label>
          <select
            value={selectedMissionId}
            onChange={(e) => setSelectedMissionId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
          >
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} - {m.targetOrg} ({m.complianceScore}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Preview Document */}
      {saveError && <p role="alert" className="no-print text-sm text-red-600 dark:text-red-300">{saveError}</p>}
      <div id="audit-report" ref={reportRef} className="p-8 sm:p-12 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise space-y-8">
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 dark:border-[#BBE7FC] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
              <span>OFFICIAL AUDIT DELIVERABLE</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {t(mission.framework)} Security Audit Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Mission Reference: <span className="font-mono font-bold text-slate-800 dark:text-white">{mission.id}</span>
            </p>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 font-mono text-xs font-bold">
              <span>SCORE: {mission.complianceScore}%</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Status: {t(mission.status)}
            </div>
          </div>
        </div>

        {/* Section 1: Executive Summary */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] flex items-center justify-center text-[10px]">
                1
              </span>
              <span>Executive Summary</span>
            </h3>

            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={handleGenerateAiSummary}
                disabled={isAiGenerating}
                className="px-2.5 py-1 rounded bg-[#D4FAF5] dark:bg-[#161F36] border border-[#BBE7FC] dark:border-[#2E3F6E] text-[#212F52] dark:text-[#BBE7FC] text-xs font-semibold hover:bg-[#BBE7FC]/50 transition-colors flex items-center space-x-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAiGenerating ? 'Preparing...' : t('generate_executive_summary')}</span>
              </button>
              {!isEditing && mission.status !== 'status_completed' && (
                <button type="button" onClick={() => setIsEditing(true)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#2A3C68]">
                  Edit draft
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E] text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line font-normal">
            {executiveSummary}
          </div>
          {isEditing && (
            <div className="no-print space-y-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Executive summary
                <textarea value={executiveSummary} onChange={(event) => setExecutiveSummary(event.target.value)} rows={5} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#3E4451] bg-white dark:bg-[#21252B] p-3 text-sm text-slate-800 dark:text-slate-100" />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Auditor notes
                <textarea value={auditorNotes} onChange={(event) => setAuditorNotes(event.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 dark:border-[#3E4451] bg-white dark:bg-[#21252B] p-3 text-sm text-slate-800 dark:text-slate-100" />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={handleSaveDraft} className="px-3 py-1.5 rounded-lg bg-[#61AFEF] text-[#1E2227] text-xs font-semibold">Save draft</button>
                <button type="button" onClick={handleCancelEdit} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#3E4451] text-xs">Cancel</button>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Audit Scope & Targets */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center space-x-2">
            <span className="w-5 h-5 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Target Organization &amp; Audit Architecture</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36]/60">
              <span className="text-[10px] uppercase font-bold text-slate-400">Target Organization</span>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{mission.targetOrg}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Sector: {t(mission.sector)}</div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36]/60">
              <span className="text-[10px] uppercase font-bold text-slate-400">Assigned Lead Auditor</span>
              <div className="font-bold text-slate-900 dark:text-white mt-0.5">{mission.leadAuditor}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Role: {t(`role_${mission.leadRole}`)}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36]/60 text-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400">Scope Perimeter</span>
            <p className="text-slate-800 dark:text-slate-200 mt-1">{mission.scope}</p>
          </div>
        </div>

        {/* Section 3: Verified Controls & Findings */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center space-x-2">
            <span className="w-5 h-5 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] flex items-center justify-center text-[10px]">
              3
            </span>
            <span>{t('audit_findings')}</span>
          </h3>

          <div className="border border-slate-200 dark:border-[#2E3F6E] rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#161F36] border-b border-slate-200 dark:border-[#2E3F6E] text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Control ID</th>
                  <th className="px-4 py-2.5">Control Name</th>
                  <th className="px-4 py-2.5">Compliance State</th>
                  <th className="px-4 py-2.5">Deficiency Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3F6E]/40">
                {mission.controls?.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-800 dark:text-[#BBE7FC]">{c.id}</td>
                    <td className="px-4 py-2.5 font-medium">{c.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.status === 'Compliant'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-red-500/10 text-red-600 dark:text-red-400'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {c.finding || 'Full conformity established.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4: Evidence Reviewed */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center space-x-2">
            <span className="w-5 h-5 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] flex items-center justify-center text-[10px]">
              4
            </span>
            <span>Evidence reviewed</span>
          </h3>

          <div className="space-y-2">
            {mission.evidence?.map((evd) => (
              <div
                key={evd.id}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E] flex flex-col sm:flex-row sm:items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-slate-800 dark:text-white mr-2">{evd.name}</span>
                  <span className="text-slate-400 text-[10px]">{evd.size}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Attestation & Signature */}
        <div className="pt-6 border-t border-slate-200 dark:border-[#2E3F6E] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400">Lead Signatory</div>
            <div className="font-bold text-slate-900 dark:text-white mt-0.5">{user.fullName}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{currentRole.name} &bull; {currentRole.clearance}</div>
          </div>

          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-slate-400">Assessment date</div>
            <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">{new Date().toLocaleDateString()}</div>
          </div>
        </div>

        {auditorNotes && (
          <section className="pt-4 border-t border-slate-200 dark:border-[#2E3F6E]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Auditor notes</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">{auditorNotes}</p>
          </section>
        )}
      </div>
    </div>
  );
};
