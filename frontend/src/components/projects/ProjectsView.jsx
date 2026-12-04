import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  FolderKanban, 
  Search, 
  Filter, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Upload, 
  ShieldCheck, 
  ShieldAlert, 
  ExternalLink, 
  Lock, 
  Eye, 
  Check, 
  X, 
  FileCheck2,
  Layers,
  ChevronRight,
  Sparkles,
  Download,
  Trash2
} from 'lucide-react';

const formatFileSize = (bytes) => (
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${Math.round(bytes / 1024)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
);

export const ProjectsView = ({ 
  missions, 
  setMissions, 
  activeMissionId, 
  setActiveMissionId,
  onOpenAiForMission,
  missionInspectionRequest,
  onMissionInspectionHandled
}) => {
  const { currentRole, currentRoleKey, canSignOff, canUpload, isReadOnly, deleteItemToRecycleBin } = useAuth();
  const { t } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('all');
  const [selectedFramework, setSelectedFramework] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  
  // Modals
  const [inspectMission, setInspectMission] = useState(null);
  const [isNewMissionModalOpen, setIsNewMissionModalOpen] = useState(false);
  const [uploadEvidenceMission, setUploadEvidenceMission] = useState(null);
  const [newEvidenceName, setNewEvidenceName] = useState('');
  const [selectedEvidenceFile, setSelectedEvidenceFile] = useState(null);
  const [newEvidenceClass, setNewEvidenceClass] = useState('classified_restricted');

  useEffect(() => {
    if (!missionInspectionRequest) return;
    const mission = missions.find((item) => item.id === missionInspectionRequest.missionId);
    if (mission) setInspectMission(mission);
    onMissionInspectionHandled?.();
  }, [missionInspectionRequest?.requestId]);

  // Filter missions
  const filteredMissions = missions.filter((m) => {
    const matchesSearch = 
      m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.targetOrg.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.leadAuditor.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSector = selectedSector === 'all' || m.sector === selectedSector;
    const matchesFramework = selectedFramework === 'all' || m.framework === selectedFramework;
    const matchesStatus = selectedStatus === 'all' || m.status === selectedStatus;

    return matchesSearch && matchesSector && matchesFramework && matchesStatus;
  });

  // Add a mission evidence record.
  const handleUploadEvidence = (e) => {
    e.preventDefault();
    if ((!newEvidenceName.trim() && !selectedEvidenceFile) || !uploadEvidenceMission) return;

    const formattedSize = selectedEvidenceFile === null
      ? 'Not recorded'
      : formatFileSize(selectedEvidenceFile.size);

    const newEvidenceItem = {
      id: `EVD-${Date.now()}`,
      name: selectedEvidenceFile?.name || newEvidenceName.trim(),
      size: formattedSize,
      classification: newEvidenceClass,
      uploadedAt: new Date().toISOString().split('T')[0]
    };

    setMissions((prev) =>
      prev.map((m) => {
        if (m.id === uploadEvidenceMission.id) {
          return {
            ...m,
            evidenceCount: m.evidenceCount + 1,
            evidence: [newEvidenceItem, ...(m.evidence || [])]
          };
        }
        return m;
      })
    );

    setNewEvidenceName('');
    setSelectedEvidenceFile(null);
    setUploadEvidenceMission(null);
  };

  // Sign off mission (requires Lead or PAM Admin)
  const handleSignOff = (missionId) => {
    if (!canSignOff) return;
    setMissions((prev) =>
      prev.map((m) => (m.id === missionId ? { ...m, status: 'status_completed' } : m))
    );
    if (inspectMission && inspectMission.id === missionId) {
      setInspectMission((prev) => ({ ...prev, status: 'status_completed' }));
    }
  };

  // Delete mission to Recycle Bin
  const handleDeleteMission = (m) => {
    const success = deleteItemToRecycleBin(m, 'Audit Mission', 'Moved from Projects', m);
    if (success) {
      setMissions((prev) => prev.filter((item) => item.id !== m.id));
    }
  };

  const getStatusBadge = (statusKey) => {
    switch (statusKey) {
      case 'status_completed':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30';
      case 'status_under_review':
        return 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/30';
      case 'status_in_progress':
        return 'bg-[#BBE7FC]/50 text-[#212F52] dark:text-[#BBE7FC] border border-[#BBE7FC]';
      case 'status_draft':
      default:
        return 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600';
    }
  };

  // Calculate days remaining to deadline (anchor date: 2026-10-26)
  const getDaysRemaining = (dueDate) => {
    if (!dueDate) return null;
    const due = new Date(dueDate).getTime();
    return Math.ceil((due - Date.now()) / (1000 * 3600 * 24));
  };

  const getDeadlineProgress = (mission) => {
    if (!mission.createdAt || !mission.dueDate) return null;
    const start = new Date(mission.createdAt).getTime();
    const end = new Date(mission.dueDate).getTime();
    const duration = end - start;
    if (!Number.isFinite(duration) || duration <= 0) return null;
    const elapsed = Date.now() - start;
    return Math.min(100, Math.max(0, Math.round((elapsed / duration) * 100)));
  };

  return (
    <div className="space-y-5">
      {/* Page Header (Clean, useless descriptive text removed) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
          <FolderKanban className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
          <span>Projects &amp; Submissions</span>
        </h1>

        {/* New Mission Button */}
        <div>
          {isReadOnly ? (
            <div 
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center space-x-1.5 cursor-not-allowed"
              title="Action Restricted"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>New Mission (Read Only)</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsNewMissionModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] text-xs font-semibold hover:opacity-95 transition-opacity flex items-center space-x-1.5 shadow-subtle"
            >
              <Plus className="w-4 h-4" />
              <span>New Mission</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle">
        <div className="flex flex-col md:flex-row gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search missions..."
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Sector Selector */}
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white focus:outline-none"
          >
            <option value="all">All Sectors</option>
            <option value="sector_banking">Banking &amp; Financial</option>
            <option value="sector_healthcare">Healthcare</option>
            <option value="sector_critical_infra">Critical Infrastructure</option>
            <option value="sector_fintech">FinTech</option>
          </select>

          {/* Framework Selector */}
          <select
            value={selectedFramework}
            onChange={(e) => setSelectedFramework(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white focus:outline-none"
          >
            <option value="all">All Frameworks</option>
            <option value="fw_iso27001">ISO/IEC 27001</option>
            <option value="fw_nis2">NIS2 Directive</option>
            <option value="fw_pci_dss">PCI-DSS v4.0</option>
            <option value="fw_dora">DORA</option>
          </select>

          {/* Status Selector */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="status_draft">Draft</option>
            <option value="status_in_progress">In Progress</option>
            <option value="status_under_review">Under Review</option>
            <option value="status_completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Missions Table with Highlight Rules */}
      <div className="bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#161F36] border-b border-slate-200 dark:border-[#2E3F6E] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Mission ID</th>
                <th className="px-4 py-3">Target Organization</th>
                <th className="px-4 py-3">Sector</th>
                <th className="px-4 py-3">Framework</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2E3F6E]/40">
              {filteredMissions.map((m) => {
                const isActive = activeMissionId === m.id;
                const isDone = m.status === 'status_completed';
                const daysLeft = getDaysRemaining(m.dueDate);
                const deadlineProgress = getDeadlineProgress(m);
                const isCloseToEnd = !isDone && daysLeft !== null
                  && (daysLeft <= 4 || (deadlineProgress !== null && deadlineProgress >= 90));

                // User's Exact Color Rules:
                // - Done missions: #54AB95 in dark mode, #A7FCE7 in light mode
                // - Close to deadline missions: #A31500 in dark mode, #FF6D57 in light mode
                let rowColorClass = '';
                if (isDone) {
                  rowColorClass = 'bg-[#A7FCE7]/70 dark:bg-[#54AB95]/30 border-l-4 border-l-[#54AB95] text-slate-900 dark:text-white';
                } else if (isCloseToEnd) {
                  rowColorClass = 'bg-[#FF6D57]/25 dark:bg-[#A31500]/35 border-l-4 border-l-[#FF6D57] dark:border-l-[#A31500] text-slate-900 dark:text-white';
                } else if (isActive) {
                  rowColorClass = 'bg-[#BBE7FC]/20 dark:bg-[#161F36]';
                } else {
                  rowColorClass = 'hover:bg-slate-50/70 dark:hover:bg-[#1B2643]/70';
                }

                return (
                  <tr
                    key={m.id}
                    className={`transition-colors ${rowColorClass}`}
                  >
                    {/* Mission ID */}
                    <td className="px-4 py-3 font-mono font-bold whitespace-nowrap">
                      {m.id}
                    </td>

                    {/* Target Org */}
                    <td className="px-4 py-3 font-semibold">
                      {m.targetOrg}
                    </td>

                    {/* Sector */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-[#161F36] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3F6E]">
                        {t(m.sector)}
                      </span>
                    </td>

                    {/* Framework */}
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-200">
                      {t(m.framework)}
                    </td>

                    {/* Deadline Column (Highlighted if close to end) */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 font-mono text-[11px]">
                        <span>{m.dueDate}</span>
                        {isCloseToEnd && (
                          <span className="px-1.5 py-0.2 rounded font-sans text-[10px] font-bold bg-[#FF6D57] text-white dark:bg-[#A31500]">
                            {daysLeft <= 0 ? 'Due Today' : `${daysLeft}d left`}
                          </span>
                        )}
                        {isDone && (
                          <span className="px-1.5 py-0.2 rounded font-sans text-[10px] font-bold bg-[#54AB95] text-white">
                            Finished
                          </span>
                        )}
                      </div>
                      {!isDone && deadlineProgress !== null && (
                        <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className={`h-full ${isCloseToEnd ? 'bg-red-500' : 'bg-[#61AFEF]'}`}
                            style={{ width: `${deadlineProgress}%` }}
                          />
                        </div>
                      )}
                    </td>

                    {/* Score */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <div className="w-14 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full ${
                              m.complianceScore >= 80
                                ? 'bg-[#54AB95]'
                                : m.complianceScore >= 60
                                ? 'bg-amber-500'
                                : 'bg-[#A31500]'
                            }`}
                            style={{ width: `${m.complianceScore}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold">
                          {m.complianceScore}%
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(m.status)}`}>
                        {t(m.status)}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {/* Select as Active */}
                        <button
                          type="button"
                          onClick={() => setActiveMissionId(m.id)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition-all ${
                            isActive
                              ? 'bg-[#212F52] text-white dark:bg-[#BBE7FC] dark:text-[#212F52] border-[#212F52] dark:border-[#BBE7FC]'
                              : 'bg-white dark:bg-[#161F36] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2E3F6E] hover:bg-slate-100 dark:hover:bg-[#2A3C68]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Select'}
                        </button>

                        {/* Inspect Details */}
                        <button
                          type="button"
                          onClick={() => setInspectMission(m)}
                          className="p-1 rounded border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
                          title="Inspect Controls & Evidence"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Upload Evidence */}
                        {canUpload && (
                          <button
                            type="button"
                            onClick={() => setUploadEvidenceMission(m)}
                            className="p-1 rounded border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
                            title="Upload Evidence"
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Move to Recycle Bin (with 3-hour lockout safety) */}
                        <button
                          type="button"
                          onClick={() => handleDeleteMission(m)}
                          className="p-1 rounded border border-slate-200 dark:border-[#2E3F6E] text-slate-400 hover:text-red-500 hover:border-red-300 transition-colors"
                          title="Move to Recycle Bin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>


      {/* Mission Inspector Modal */}
      {inspectMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-4xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2E3F6E] flex items-center justify-between bg-slate-50 dark:bg-[#161F36]">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-[#BBE7FC] dark:text-[#212F52]">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-sm text-[#212F52] dark:text-[#BBE7FC]">
                      {inspectMission.id}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(inspectMission.status)}`}>
                      {t(inspectMission.status)}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {inspectMission.targetOrg}
                  </h2>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {/* Sign-off button with RBAC rules */}
                {inspectMission.status !== 'status_completed' && (
                  canSignOff ? (
                    <button
                      type="button"
                      onClick={() => handleSignOff(inspectMission.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center space-x-1.5 transition-colors shadow-subtle"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t('sign_off_mission')}</span>
                    </button>
                  ) : (
                    <div 
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center space-x-1 cursor-not-allowed"
                      title={t('requires_lead_auditor')}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{t('requires_lead_auditor')}</span>
                    </div>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setInspectMission(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#2A3C68] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Mission Scope & Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    {t('col_sector')} / {t('col_framework')}
                  </span>
                  <div className="font-semibold text-slate-800 dark:text-white mt-1">
                    {t(inspectMission.sector)} &bull; {t(inspectMission.framework)}
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    {t('col_lead_auditor')}
                  </span>
                  <div className="font-semibold text-slate-800 dark:text-white mt-1">
                    {inspectMission.leadAuditor}
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Compliance Score
                  </span>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                    {inspectMission.complianceScore}% &bull; {inspectMission.evidenceCount} Evidences
                  </div>
                </div>
              </div>

              {/* Scope Description */}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E]">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  {t('mission_scope')}
                </span>
                <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                  {inspectMission.scope}
                </p>
              </div>

              {/* Control Checklist */}
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-3 flex items-center space-x-1.5">
                  <FileCheck2 className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
                  <span>{t('controls_checklist')} ({inspectMission.controls?.length || 0})</span>
                </h3>
                <div className="space-y-2">
                  {inspectMission.controls?.map((ctrl) => (
                    <div
                      key={ctrl.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-[#BBE7FC]">
                            {ctrl.id}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {ctrl.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ctrl.status === 'Compliant'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-red-500/10 text-red-600 dark:text-red-400'
                          }`}>
                            {ctrl.status}
                          </span>
                        </div>
                        {ctrl.finding && (
                          <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                            Deficiency: {ctrl.finding}
                          </p>
                        )}
                      </div>

                      <span className="text-[10px] text-slate-400 font-mono">
                        Ref: {ctrl.evidenceId || 'N/A'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mission evidence */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center space-x-1.5">
                    <FileText className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
                    <span>{t('evidence_vault')} ({inspectMission.evidence?.length || 0})</span>
                  </h3>
                  {canUpload && (
                    <button
                      type="button"
                      onClick={() => setUploadEvidenceMission(inspectMission)}
                      className="px-2.5 py-1 rounded bg-[#BBE7FC]/30 text-[#212F52] dark:text-[#BBE7FC] font-semibold text-[11px] hover:bg-[#BBE7FC]/50 transition-colors flex items-center space-x-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{t('upload_evidence')}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {inspectMission.evidence?.map((evd) => (
                    <div
                      key={evd.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {evd.id}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {evd.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-[#212F52] text-slate-600 dark:text-slate-300">
                            {t(evd.classification)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                        <span>{evd.size}</span>
                        <span>&bull;</span>
                        <span>{evd.uploadedAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">
                Mission records are available to authorized auditors.
              </span>
              <button
                type="button"
                onClick={() => setInspectMission(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-[#2A3C68] text-slate-800 dark:text-white font-semibold hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Evidence Modal */}
      {uploadEvidenceMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2E3F6E] flex items-center justify-between bg-slate-50 dark:bg-[#161F36]">
              <div className="flex items-center space-x-2">
                <Upload className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('upload_evidence')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUploadEvidenceMission(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadEvidence} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Target Mission:
                </label>
                <div className="p-2 rounded bg-slate-100 dark:bg-[#161F36] font-mono font-semibold">
                  {uploadEvidenceMission.id} - {uploadEvidenceMission.targetOrg}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Evidence file
                </label>
                  <div className="space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-slate-200 dark:hover:bg-[#2A3C68]">
                      <Upload className="h-4 w-4" />
                      Choose a file from this device
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0] || null;
                          setSelectedEvidenceFile(file);
                          if (file) setNewEvidenceName(file.name);
                        }}
                      />
                    </label>
                    {selectedEvidenceFile ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Selected: <span className="font-semibold">{selectedEvidenceFile.name}</span> ({formatFileSize(selectedEvidenceFile.size)})
                      </p>
                    ) : (
                      <>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Or add a filename for a record already stored elsewhere.</p>
                        <input
                          type="text"
                          value={newEvidenceName}
                          onChange={(event) => {
                            setNewEvidenceName(event.target.value);
                            setSelectedEvidenceFile(null);
                          }}
                          placeholder="Evidence filename"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#212F52] dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
                        />
                      </>
                    )}
                    <p className="text-[11px] text-amber-700 dark:text-amber-300">
                      This demo records the file name and size only; it does not upload or retain file contents.
                    </p>
                  </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Security Classification:
                </label>
                <select
                  value={newEvidenceClass}
                  onChange={(e) => setNewEvidenceClass(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="classified_confidential">{t('classified_confidential')}</option>
                  <option value="classified_restricted">{t('classified_restricted')}</option>
                  <option value="classified_secret">{t('classified_secret')}</option>
                </select>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 dark:bg-[#161F36] dark:border-[#2E3F6E] dark:text-slate-300">
                The evidence record will be added to the selected mission for review.
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setUploadEvidenceMission(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F36]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold hover:opacity-90 transition-opacity"
                >
                  Add evidence
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Mission Modal */}
      {isNewMissionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2E3F6E] flex items-center justify-between bg-slate-50 dark:bg-[#161F36]">
              <div className="flex items-center space-x-2">
                <FolderKanban className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('new_mission_btn')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewMissionModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const newId = `AUD-2026-${Math.floor(100 + Math.random() * 900)}`;
                const newMission = {
                  id: newId,
                  targetOrg: formData.get('targetOrg'),
                  sector: formData.get('sector'),
                  framework: formData.get('framework'),
                  leadAuditor: currentRole.name,
                  leadRole: currentRoleKey,
                  status: 'status_draft',
                  complianceScore: 0,
                  scope: formData.get('scope'),
                  evidenceCount: 0,
                  findingsCount: 0,
                  criticalGaps: 0,
                  createdAt: new Date().toISOString().split('T')[0],
                  dueDate: '2026-12-31',
                  description: formData.get('description'),
                  controls: [],
                  evidence: []
                };
                setMissions((prev) => [newMission, ...prev]);
                setIsNewMissionModalOpen(false);
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  {t('col_target_org')}:
                </label>
                <input
                  type="text"
                  name="targetOrg"
                  required
                  placeholder="e.g., Global Aerospace Avionics SAS"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('col_sector')}:
                  </label>
                  <select
                    name="sector"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="sector_banking">{t('sector_banking')}</option>
                    <option value="sector_healthcare">{t('sector_healthcare')}</option>
                    <option value="sector_critical_infra">{t('sector_critical_infra')}</option>
                    <option value="sector_fintech">{t('sector_fintech')}</option>
                    <option value="sector_aerospace">{t('sector_aerospace')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    {t('col_framework')}:
                  </label>
                  <select
                    name="framework"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="fw_iso27001">ISO/IEC 27001:2022</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Information security scope:
                </label>
                <textarea
                  name="scope"
                  rows={2}
                  placeholder="Systems, identities, networks, and data included in the security audit..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Security audit objective:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Security objectives and ISO/IEC 27001:2022 controls to assess..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewMissionModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F36]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold hover:opacity-90 transition-opacity"
                >
                  Create Mission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
