import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { 
  Bell, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  Trash2, 
  Check, 
  Clock, 
  Layers,
  Sparkles
} from 'lucide-react';

export const NotificationsView = ({ notifications, setNotifications, onNavigate }) => {
  const { t } = useLanguage();

  const [selectedSeverity, setSelectedSeverity] = useState('all');

  const handleMarkAllRead = () => {
    setNotifications((previous) => previous.map((n) => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    setNotifications([]);
  };

  const handleOpenNotification = (notification) => {
    if (!notification.read) {
      setNotifications((previous) =>
        previous.map((item) => item.id === notification.id ? { ...item, read: true } : item)
      );
    }
    onNavigate?.(notification);
  };

  const filteredNotifications = notifications.filter((n) => {
    if (selectedSeverity === 'all') return true;
    return n.severity === selectedSeverity;
  });

  const getSeverityIcon = (severity, type) => {
    if (severity === 'severity_critical' || type === 'pam') {
      return <ShieldAlert className="w-4 h-4 text-red-500" />;
    }
    if (severity === 'severity_warning' || type === 'ai') {
      return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    }
    return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <Bell className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('notifications_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('notifications_subtitle')}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] hover:bg-slate-50 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 shadow-subtle transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{t('mark_all_read')}</span>
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] hover:bg-slate-50 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center space-x-1.5 shadow-subtle transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('clear_notifications')}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="p-3 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Alerts' },
          { id: 'severity_critical', label: t('severity_critical') },
          { id: 'severity_warning', label: t('severity_warning') },
          { id: 'severity_info', label: t('severity_info') }
        ].map((sev) => (
          <button
            key={sev.id}
            onClick={() => setSelectedSeverity(sev.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedSeverity === sev.id
                ? 'bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52]'
                : 'bg-slate-100 dark:bg-[#161F36] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#2A3C68]'
            }`}
          >
            {sev.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="p-12 text-center rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] text-slate-400 text-xs">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>No active alerts in this category.</p>
          </div>
        ) : (
          filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              role="button"
              tabIndex={notif.missionId || notif.standardId || notif.destinationTab ? 0 : undefined}
              onClick={() => handleOpenNotification(notif)}
              onKeyDown={(event) => {
                if ((event.key === 'Enter' || event.key === ' ') &&
                    (notif.missionId || notif.standardId || notif.destinationTab)) {
                  event.preventDefault();
                  handleOpenNotification(notif);
                }
              }}
              className={`p-4 rounded-xl border transition-all flex items-start space-x-3.5 ${
                notif.read
                  ? 'bg-white dark:bg-[#212F52] border-slate-200 dark:border-[#2E3F6E]'
                  : 'bg-[#BBE7FC]/10 dark:bg-[#161F36] border-[#BBE7FC] dark:border-[#2E3F6E] shadow-subtle'
              } ${notif.missionId || notif.standardId || notif.destinationTab ? 'cursor-pointer hover:border-[#212F52] dark:hover:border-[#BBE7FC] focus:outline-none focus:ring-2 focus:ring-[#212F52] dark:focus:ring-[#BBE7FC]' : ''}`}
            >
              <div className="p-2 rounded-lg bg-slate-100 dark:bg-[#212F52] flex-shrink-0 mt-0.5">
                {getSeverityIcon(notif.severity, notif.type)}
              </div>

              <div className="flex-1 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {notif.timestamp}
                  </span>
                </div>

                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {notif.message}
                </p>

                <div className="mt-2 flex items-center space-x-2 text-[10px]">
                  <span className="font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-[#161F36] text-slate-500 dark:text-slate-400">
                    ID: {notif.id}
                  </span>
                  <span className={`px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                    notif.severity === 'severity_critical'
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                      : notif.severity === 'severity_warning'
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {t(notif.severity)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
