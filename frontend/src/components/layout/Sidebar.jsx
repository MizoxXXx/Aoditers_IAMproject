import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  FolderKanban, 
  Bot, 
  FileText, 
  PenTool, 
  Bookmark, 
  MessageSquare, 
  Bell, 
  UserCheck, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Trash2,
  Clock,
  RotateCcw,
  BookOpenCheck,
  Check,
  X,
  ShieldCheck
} from 'lucide-react';

export const Sidebar = ({ 
  currentTab, 
  setCurrentTab, 
  isCollapsed, 
  setIsCollapsed,
  sidebarWidth = 240,
  onSidebarWidthChange,
  dockSide = 'left',
  onDockSideChange,
  unreadMessageCount = 0,
  unreadCount,
  projectCount = 0
}) => {
  const { 
    currentRole, 
    currentRoleKey,
    user,
    formattedWorkHours, 
    workSessionTtl, 
    isSessionWarning, 
    unreadRecycleBinCount,
    workSessionRequests,
    requestWorkSessionExtension,
    extendWorkSession,
    approveWorkSessionExtension,
    rejectWorkSessionExtension
  } = useAuth();
  const { t } = useLanguage();
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
  const [extensionHours, setExtensionHours] = useState('1');
  const [extensionFeedback, setExtensionFeedback] = useState('');
  const [extensionFailed, setExtensionFailed] = useState(false);
  const sidebarDragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startWidth: sidebarWidth,
    startSide: dockSide
  });
  const [isDraggingBoundary, setIsDraggingBoundary] = useState(false);
  const [previewSide, setPreviewSide] = useState(dockSide);
  const [dragOffset, setDragOffset] = useState(0);
  const isTimeAdmin = currentRoleKey === 'admin_pam';
  const pendingTimeRequests = workSessionRequests.filter((request) => request.status === 'pending');
  const ownLatestRequest = workSessionRequests.find((request) => (
    request.requesterId === (user.username || user.email)
  ));

  useEffect(() => {
    if (!extensionFeedback || extensionFailed) return undefined;
    const timeoutId = window.setTimeout(() => {
      setExtensionFeedback('');
      setIsExtensionDialogOpen(false);
    }, 3000);
    return () => window.clearTimeout(timeoutId);
  }, [extensionFeedback, extensionFailed]);

  const submitTimeExtension = (event) => {
    event.preventDefault();
    const success = isTimeAdmin
      ? extendWorkSession(extensionHours)
      : requestWorkSessionExtension(extensionHours);
    if (!success) {
      const hours = Number(extensionHours);
      setExtensionFeedback(Number.isInteger(hours) && hours >= 1 && hours <= 8
        ? t('time_extension_failed')
        : t('time_extension_invalid'));
      setExtensionFailed(true);
      return;
    }
    setExtensionFailed(false);
    setExtensionFeedback(isTimeAdmin ? t('time_extension_added') : t('time_extension_requested'));
  };

  const handleSidebarPointerDown = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    sidebarDragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: isCollapsed ? 64 : sidebarWidth,
      startSide: dockSide
    };
    setIsDraggingBoundary(true);
    setPreviewSide(dockSide);
    setDragOffset(0);
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const handleSidebarPointerMove = (event) => {
    if (!sidebarDragRef.current.active) return;
    const drag = sidebarDragRef.current;
    const deltaX = event.clientX - drag.startX;
    const crossingMidpoint = event.clientX >= window.innerWidth / 2
      ? drag.startSide === 'left'
      : drag.startSide === 'right';

    if (crossingMidpoint) {
      setPreviewSide(drag.startSide === 'left' ? 'right' : 'left');
      setDragOffset(deltaX);
      return;
    }

    setPreviewSide(drag.startSide);
    setDragOffset(0);
    if (isCollapsed) return;

    const widthDelta = dockSide === 'left' ? deltaX : -deltaX;
    const nextWidth = Math.min(360, Math.max(180, drag.startWidth + widthDelta));
    onSidebarWidthChange?.(nextWidth);
  };

  const handleSidebarPointerUp = (event) => {
    if (!sidebarDragRef.current.active) return;
    const nextSide = event.clientX >= window.innerWidth / 2 ? 'right' : 'left';
    if (nextSide !== dockSide) onDockSideChange?.(nextSide);
    sidebarDragRef.current.active = false;
    setIsDraggingBoundary(false);
    setPreviewSide(nextSide);
    setDragOffset(0);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  const handleSidebarPointerCancel = () => {
    sidebarDragRef.current.active = false;
    setIsDraggingBoundary(false);
    setPreviewSide(dockSide);
    setDragOffset(0);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  const navItems = [
    {
      id: 'projects',
      label: 'nav_projects',
      icon: FolderKanban,
      badge: projectCount > 0 ? `${projectCount}` : null
    },
    {
      id: 'ai-assistant',
      label: 'nav_ai_assistant',
      icon: Bot
    },
    {
      id: 'reports',
      label: 'nav_reports',
      icon: FileText
    },
    {
      id: 'standards',
      label: 'nav_standards',
      icon: BookOpenCheck
    },
    {
      id: 'notes',
      label: 'nav_notes',
      icon: PenTool
    },
    {
      id: 'saved',
      label: 'nav_saved',
      icon: Bookmark
    },
    {
      id: 'messages',
      label: 'nav_messages',
      icon: MessageSquare,
      badge: unreadMessageCount > 0 ? `${unreadMessageCount}` : null
    },
    {
      id: 'notifications',
      label: 'nav_notifications',
      icon: Bell,
      badge: unreadCount > 0 ? `${unreadCount}` : null,
      badgeClass: 'bg-red-500 text-white'
    },
    {
      id: 'recycle-bin',
      label: 'nav_recycle_bin',
      icon: Trash2,
      badge: unreadRecycleBinCount > 0 ? `${unreadRecycleBinCount}` : null
    },
    {
      id: 'profile',
      label: 'nav_profile',
      icon: UserCheck
    },
    ...(currentRoleKey === 'admin_pam'
      ? [{
          id: 'admin',
          label: 'nav_admin',
          icon: ShieldCheck
        }]
      : []),
    {
      id: 'settings',
      label: 'nav_settings',
      icon: Settings
    }
  ];

  // Percentage of 8-hour workday remaining (28,800s total)
  const workPercentage = Math.min(100, Math.max(0, Math.round((workSessionTtl / 28800) * 100)));

  return (
    <aside 
      style={{
        width: isCollapsed ? 64 : sidebarWidth,
        transform: `translateX(${dragOffset}px)`
      }}
      className={`relative z-30 m-2 flex h-[calc(100vh-16px)] min-h-0 shrink-0 flex-col justify-between overflow-hidden rounded-2xl border bg-[#FFFFFF] shadow-[8px_0_28px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/5 dark:bg-[#212F52] dark:shadow-[8px_0_30px_rgba(0,0,0,0.38)] dark:ring-white/5 ${
        dockSide === 'right' ? 'border-l' : 'border-r'
      } border-slate-200 dark:border-[#2E3F6E] ${isDraggingBoundary ? 'select-none' : 'transition-[width,transform] duration-150'}`}
    >
      {isDraggingBoundary && (
        <div
          className={`pointer-events-none fixed inset-y-0 z-[70] w-1 ${
            previewSide === 'left' ? 'left-0' : 'right-0'
          } bg-[#61AFEF] shadow-[0_0_18px_rgba(97,175,239,0.9)]`}
        />
      )}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Move or resize sidebar"
        tabIndex={0}
        onPointerDown={handleSidebarPointerDown}
        onPointerMove={handleSidebarPointerMove}
        onPointerUp={handleSidebarPointerUp}
        onPointerCancel={handleSidebarPointerCancel}
        className={`absolute inset-y-0 z-50 flex w-8 items-center justify-center cursor-ew-resize touch-none transition-colors ${
          isDraggingBoundary ? 'bg-[#61AFEF]/10' : 'hover:bg-[#61AFEF]/5'
        } ${dockSide === 'left' ? '-right-4' : '-left-4'}`}
        title="Drag to resize or move sidebar"
      >
        <span
          className={`pointer-events-none h-full w-px transition-opacity ${
            isDraggingBoundary ? 'opacity-100' : 'opacity-0'
          } bg-[#61AFEF]`}
        />
      </div>
      {/* Top Branding with Aoditers_logo.png */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="h-16 flex items-center justify-between px-3.5 border-b border-slate-200 dark:border-[#2E3F6E]">
          {!isCollapsed && (
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <img
                src="/Aoditers_logo.png"
                alt="Aoditers.iccn"
                className="w-8 h-8 rounded-lg object-contain shadow-subtle flex-shrink-0"
              />
              <div className="flex flex-col truncate">
                <span className="font-extrabold text-sm tracking-tight text-[#212F52] dark:text-[#FFFFFF]">
                  Aoditers.iccn
                </span>
              </div>
            </div>
          )}

          {isCollapsed && (
            <div className="w-full flex justify-center">
              <img
                src="/Aoditers_logo.png"
                alt="Aoditers.iccn"
                className="w-8 h-8 rounded-lg object-contain shadow-subtle"
              />
            </div>
          )}

          <div className="flex items-center gap-1">
          {/* Collapse Button */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
              title={t('nav_collapse_sidebar')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          </div>
        </div>

        {/* Navigation List */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center rounded-lg transition-all text-xs font-semibold group relative ${
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#BBE7FC]/40 dark:bg-[#161F36] text-[#212F52] dark:text-[#BBE7FC] border border-[#BBE7FC] dark:border-[#2E3F6E]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#2A3C68] hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
                title={isCollapsed ? t(item.label) : undefined}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#212F52] dark:text-[#BBE7FC]'
                        : 'text-slate-400 dark:text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{t(item.label)}</span>
                  )}
                </div>

                {!isCollapsed && item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tracking-wider ${
                      item.badgeClass
                        ? item.badgeClass
                        : 'bg-slate-100 dark:bg-[#2E3F6E] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {isCollapsed && item.badge && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#212F52]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom of Sidebar: Work Hours Session (8 hours from 8:00 AM) */}
      <div className="p-2 border-t border-slate-200 dark:border-[#2E3F6E]">
        {isCollapsed ? (
          <div className="flex flex-col items-center py-1">
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors mb-2"
              title={t('nav_expand_sidebar')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-[#161F36] text-[10px] font-bold text-slate-700 dark:text-slate-200"
              title={`${t('nav_work_hours_session')}: ${formattedWorkHours}`}
            >
              <Clock className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
            </div>
          </div>
        ) : (
          <div className="max-h-[45vh] overflow-y-auto p-2.5 rounded-lg bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E]">
            <div className="flex items-center justify-between mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-[#212F52] dark:text-[#BBE7FC]" />
                <span>{t('nav_work_shift')}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsExtensionDialogOpen((open) => !open);
                  setExtensionFeedback('');
                  setExtensionFailed(false);
                }}
                aria-label={isTimeAdmin ? t('time_add_hours') : t('time_request_hours')}
                className="hover:text-slate-600 dark:hover:text-white transition-colors"
                title={isTimeAdmin ? t('time_add_hours') : t('time_request_hours')}
              >
                <RotateCcw className="w-2.5 h-2.5" />
              </button>
            </div>
            
            <div className="font-mono text-xs font-bold text-slate-800 dark:text-white flex items-center justify-between">
              <span>{formattedWorkHours}</span>
              <span className="text-[10px] text-slate-400 font-normal">8:00 AM - 4:00 PM</span>
            </div>

            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div 
                className={`h-full transition-all duration-500 ${
                  isSessionWarning ? 'bg-amber-500' : 'bg-[#212F52] dark:bg-[#BBE7FC]'
                }`}
                style={{ width: `${workPercentage}%` }}
              />
            </div>

            {isExtensionDialogOpen && (
              <form onSubmit={submitTimeExtension} className="mt-2 space-y-2 border-t border-slate-200 pt-2 dark:border-[#2E3F6E]">
                <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {isTimeAdmin ? t('time_admin_add_description') : t('time_request_description')}
                </p>
                <div className="flex items-center gap-2">
                  <label htmlFor="work-session-extension-hours" className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    {t('time_hours')}
                  </label>
                  <input
                    id="work-session-extension-hours"
                    type="number"
                    min="1"
                    max="8"
                    step="1"
                    required
                    value={extensionHours}
                    onChange={(event) => setExtensionHours(event.target.value)}
                    className="w-14 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="flex-1 rounded bg-[#212F52] px-2 py-1.5 text-[10px] font-semibold text-white hover:opacity-90 dark:bg-[#BBE7FC] dark:text-[#212F52]"
                  >
                    {isTimeAdmin ? t('time_add_hours') : t('time_send_request')}
                  </button>
                </div>
                {extensionFeedback && (
                  <p role={extensionFailed ? 'alert' : 'status'} className={`text-[10px] ${
                    extensionFailed ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'
                  }`}>
                    {extensionFeedback}
                  </p>
                )}
              </form>
            )}

            {isTimeAdmin && pendingTimeRequests.length > 0 && (
              <div className="mt-2 space-y-2 border-t border-slate-200 pt-2 dark:border-[#2E3F6E]">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t('time_pending_requests')} ({pendingTimeRequests.length})
                </p>
                {pendingTimeRequests.map((request) => (
                  <div key={request.id} className="rounded-md border border-slate-200 bg-white p-2 dark:border-[#2E3F6E] dark:bg-[#212F52]">
                    <p className="truncate text-[10px] font-semibold text-slate-800 dark:text-white">
                      {request.requesterName}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                      {t('time_request_for')} {request.requestedHours} {t('time_hours')}
                    </p>
                    <div className="mt-1.5 flex gap-1">
                      <button
                        type="button"
                        onClick={() => approveWorkSessionExtension(request.id)}
                        aria-label={`${t('time_approve')} ${request.requesterName}`}
                        className="flex flex-1 items-center justify-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3 w-3" />
                        {t('time_approve')}
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectWorkSessionExtension(request.id)}
                        aria-label={`${t('time_reject')} ${request.requesterName}`}
                        className="flex items-center justify-center rounded bg-slate-100 px-2 py-1 text-slate-600 hover:bg-red-50 hover:text-red-600 dark:bg-[#161F36] dark:text-slate-300 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isTimeAdmin && ownLatestRequest && (
              <p className="mt-2 border-t border-slate-200 pt-2 text-[10px] text-slate-600 dark:border-[#2E3F6E] dark:text-slate-300">
                {t('time_latest_request')}: {t(`time_request_status_${ownLatestRequest.status}`)}
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
