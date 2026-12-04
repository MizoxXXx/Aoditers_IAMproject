import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Trash2, 
  RotateCcw, 
  ShieldAlert, 
  Clock, 
  FileText, 
  Check, 
  AlertTriangle,
  Eye,
  X,
  Image
} from 'lucide-react';

export const RecycleBinView = ({ onRestoreItem }) => {
  const {
    recycleBin,
    restoreItemFromRecycleBin,
    markRecycleBinItemSeen,
    canDeleteItem
  } = useAuth();
  const lockoutStatus = canDeleteItem();
  const [selectedItem, setSelectedItem] = React.useState(null);

  const handleRestore = (id) => {
    const item = restoreItemFromRecycleBin(id);
    if (item && onRestoreItem) {
      onRestoreItem(item);
    }
  };

  const lockoutMinutes = Math.ceil(lockoutStatus.remainingSeconds / 60);
  const selectedData = selectedItem?.data || {};
  const detailFields = selectedItem
    ? [
        ['Removal reason', selectedItem.reason],
      ['Removed by', selectedItem.removedBy],
      ['Assigned mission', selectedItem.assignedMission?.title || selectedItem.assignedMission?.id],
        ['Mission ID', selectedItem.assignedMission?.id || selectedItem.data?.missionId],
        ['Assigned auditor', selectedItem.assignedMission?.leadAuditor],
        ['Mission organization', selectedItem.assignedMission?.targetOrg],
        ['Mission framework', selectedItem.assignedMission?.framework],
        ['Mission status', selectedItem.assignedMission?.status],
        ['Mission', selectedData.missionId],
        ['Organization', selectedData.targetOrg],
        ['Framework', selectedData.framework],
        ['Sector', selectedData.sector],
        ['Status', selectedData.status],
        ['Deadline', selectedData.dueDate],
        ['Compliance score', selectedData.complianceScore == null ? null : `${selectedData.complianceScore}%`],
        ['Lead auditor', selectedData.leadAuditor],
        ['Author', selectedData.author],
        ['Created', selectedData.createdAt || selectedData.date],
        ['Description', selectedData.description],
        ['Scope', selectedData.scope],
        ['Notes', selectedData.content],
        ['Tags', Array.isArray(selectedData.tags) ? selectedData.tags.join(', ') : null],
        ['Evidence items', Array.isArray(selectedData.evidence) ? `${selectedData.evidence.length} item(s)` : null],
        ['Control items', Array.isArray(selectedData.controls) ? `${selectedData.controls.length} item(s)` : null]
      ].filter(([, value]) => value !== undefined && value !== null && value !== '')
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <Trash2 className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>Recycle Bin</span>
          </h1>
        </div>

        {/* 3-Hour Lockout Status Pill */}
        {!lockoutStatus.allowed ? (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-semibold">
            <Clock className="w-4 h-4 text-amber-500" />
            <span>3-Hour Deletion Lockout Active ({lockoutMinutes}m remaining)</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <Check className="w-4 h-4 text-emerald-500" />
            <span>Deletion Safety Window Ready</span>
          </div>
        )}
      </div>

      {/* Accidental Deletion Safety Card */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle flex items-start space-x-3 text-xs">
        <ShieldAlert className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC] flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed text-slate-700 dark:text-slate-300">
          <span className="font-bold text-slate-900 dark:text-white mr-1">
            Removed items:
          </span>
          Review an item's details before restoring it. Restoring returns the item to its original place in the workspace.
        </div>
      </div>

      {/* Removed Items Table */}
      <div className="bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden">
        {recycleBin.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Trash2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">Recycle Bin is empty.</p>
            <p className="text-[11px] text-slate-400 mt-1">No items have been removed from your audit workspace.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#161F36] border-b border-slate-200 dark:border-[#2E3F6E] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Item Identifier</th>
                  <th className="px-4 py-3">Item Title / Details</th>
                  <th className="px-4 py-3">Artifact Category</th>
                  <th className="px-4 py-3">Removed Timestamp</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3F6E]/40">
                {recycleBin.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1B2643]/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-[#BBE7FC]">
                      <span className="inline-flex items-center gap-2">
                        {item.id}
                        {!item.seen && (
                          <span className="rounded-full bg-blue-100 px-1.5 py-0.5 font-sans text-[9px] font-bold uppercase text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">
                            New
                          </span>
                        )}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">
                      {item.title}
                    </td>

                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-[#161F36] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3F6E]">
                        {item.type}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                      {item.deletedAt}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            markRecycleBinItemSeen(item.id);
                            setSelectedItem(item);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#3E4451] dark:text-slate-200 dark:hover:bg-[#2C313A]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRestore(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#61AFEF]/40 bg-[#61AFEF]/10 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-[#61AFEF]/20 dark:text-slate-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedItem(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="removed-item-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#3E4451] dark:bg-[#21252B]"
          >
            <header className="sticky top-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 p-5 backdrop-blur dark:border-[#3E4451] dark:bg-[#21252B]/95">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {selectedItem.type} · Removed {selectedItem.deletedAt}
                </p>
                <h2 id="removed-item-title" className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {selectedItem.title}
                </h2>
                <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  Original ID: {selectedItem.originalId || 'Not recorded'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close item details"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#2C313A]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-5 p-5">
              {detailFields.length > 0 ? (
                <dl className="grid gap-3 sm:grid-cols-2">
                  {detailFields.map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-[#3E4451] dark:bg-[#282C34]">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
                      <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800 dark:text-slate-100">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300">No additional details were saved for this item.</p>
              )}

              {selectedItem.data?.sketchUrl && (
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <Image className="h-4 w-4" />
                    Saved sketch
                  </h3>
                  <img
                    src={selectedItem.data.sketchUrl}
                    alt={`Saved sketch for ${selectedItem.title}`}
                    className="max-h-80 w-full rounded-lg border border-slate-200 bg-white object-contain dark:border-[#3E4451]"
                  />
                </div>
              )}

              {Array.isArray(selectedItem.data?.evidence) && selectedItem.data.evidence.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">Evidence records</h3>
                  <ul className="space-y-2">
                    {selectedItem.data.evidence.map((evidence) => (
                      <li key={evidence.id} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-[#3E4451]">
                        <span className="font-semibold">{evidence.name}</span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{evidence.size || ''}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <footer className="flex justify-end gap-2 border-t border-slate-200 p-4 dark:border-[#3E4451]">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#3E4451] dark:text-slate-200 dark:hover:bg-[#2C313A]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRestore(selectedItem.id);
                  setSelectedItem(null);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#61AFEF] px-4 py-2 text-xs font-semibold text-[#1E2227] hover:bg-[#78BDF2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore item
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};
