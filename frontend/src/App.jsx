import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import { LoginPage } from './components/auth/LoginPage';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ProjectsView } from './components/projects/ProjectsView';
import { AiRiskAssistant } from './components/ai/AiRiskAssistant';
import { ReportsView } from './components/reports/ReportsView';
import { NotesView } from './components/notes/NotesView';
import { SavedView } from './components/saved/SavedView';
import { MessagesView } from './components/messages/MessagesView';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ProfileView } from './components/profile/ProfileView';
import { SettingsView } from './components/settings/SettingsView';
import { StandardsView } from './components/standards/StandardsView';
import { RecycleBinView } from './components/recycle/RecycleBinView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { mockMissions, mockNotifications } from './data/mockData';
import { Sparkles } from 'lucide-react';

const workspaceTabs = [
  'projects',
  'ai-assistant',
  'reports',
  'standards',
  'notes',
  'saved',
  'messages',
  'notifications',
  'recycle-bin',
  'profile',
  'settings',
  'admin'
];

const createInitialChatState = () => ({
  activeSessionId: 'chat-default',
  sessions: [{
    id: 'chat-default',
    title: 'New discussion',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: []
  }]
});

const loadChatState = () => {
  const stored = localStorage.getItem('aegis_ai_chat_sessions');
  if (!stored) return createInitialChatState();

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed.sessions) || parsed.sessions.length === 0) {
      return createInitialChatState();
    }

    const sessions = parsed.sessions
      .filter((session) => session && typeof session.id === 'string')
      .map((session) => ({
        ...session,
        title: typeof session.title === 'string' ? session.title : 'New discussion',
        messages: Array.isArray(session.messages) ? session.messages : []
      }));
    const activeSessionId = sessions.some((session) => session.id === parsed.activeSessionId)
      ? parsed.activeSessionId
      : sessions[0]?.id;

    return sessions.length ? { activeSessionId, sessions } : createInitialChatState();
  } catch (error) {
    console.error('Unable to restore assistant discussions:', error);
    return createInitialChatState();
  }
};

export function App() {
  const { isAuthenticated, isAuthLoading, authError, retrySession, currentRoleKey } = useAuth();
  const { t } = useLanguage();
  
  // Navigation State
  const [currentTab, setCurrentTab] = useState(() => {
    const savedTab = localStorage.getItem('aegis_current_tab');
    return workspaceTabs.includes(savedTab) ? savedTab : 'projects';
  });
  const mainContentRef = useRef(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(
    () => Number(localStorage.getItem('aegis_sidebar_width')) || 240
  );
  const [sidebarSide, setSidebarSide] = useState(
    () => localStorage.getItem('aegis_sidebar_side') === 'right' ? 'right' : 'left'
  );

  // Global Missions State
  const [missions, setMissions] = useState(mockMissions);
  const [seenMissionIds, setSeenMissionIds] = useState(() => {
    const stored = localStorage.getItem('aegis_seen_missions');
    if (!stored) return [];
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Unable to restore seen missions:', error);
      return [];
    }
  });
  const unseenMissionCount = missions.filter((mission) => !seenMissionIds.includes(mission.id)).length;
  const [activeMissionId, setActiveMissionId] = useState(mockMissions[0].id);
  const [missionInspectionRequest, setMissionInspectionRequest] = useState(null);
  const [standardToOpen, setStandardToOpen] = useState(null);

  // Modals & Drawers
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [promptToLoadInAi, setPromptToLoadInAi] = useState('');
  const [assistantChatState, setAssistantChatState] = useState(loadChatState);
  const [chatPersistenceError, setChatPersistenceError] = useState('');
  const activeChatSession = assistantChatState.sessions.find(
    (session) => session.id === assistantChatState.activeSessionId
  ) || assistantChatState.sessions[0];

  useEffect(() => {
    try {
      localStorage.setItem('aegis_ai_chat_sessions', JSON.stringify(assistantChatState));
      setChatPersistenceError('');
    } catch (error) {
      console.error('Unable to persist assistant discussions:', error);
      setChatPersistenceError('Chat history could not be saved in this browser. Check available storage.');
    }
  }, [assistantChatState]);

  const handleCreateChatSession = () => {
    const now = new Date().toISOString();
    const session = {
      id: globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}`,
      title: 'New discussion',
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    setAssistantChatState((previous) => ({
      activeSessionId: session.id,
      sessions: [session, ...previous.sessions]
    }));
  };

  const handleSelectChatSession = (sessionId) => {
    setAssistantChatState((previous) => previous.sessions.some((session) => session.id === sessionId)
      ? { ...previous, activeSessionId: sessionId }
      : previous);
  };

  const handleRenameChatSession = (sessionId, title) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    setAssistantChatState((previous) => ({
      ...previous,
      sessions: previous.sessions.map((session) => session.id === sessionId
        ? { ...session, title: trimmedTitle }
        : session)
    }));
  };

  const handleDeleteChatSession = (sessionId) => {
    const sessionIndex = assistantChatState.sessions.findIndex((session) => session.id === sessionId);
    if (sessionIndex < 0) return;

    try {
      localStorage.removeItem(`aegis_ai_draft_${sessionId}`);
      localStorage.removeItem(`aegis_ai_attachments_${sessionId}`);
    } catch (error) {
      console.error('Unable to remove the deleted assistant discussion draft:', error);
    }

    setAssistantChatState((previous) => {
      const sessions = previous.sessions.filter((session) => session.id !== sessionId);
      if (sessions.length === 0) {
        const replacement = {
          id: globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}`,
          title: 'New discussion',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: []
        };
        return { activeSessionId: replacement.id, sessions: [replacement] };
      }

      const nextActiveSessionId = previous.activeSessionId === sessionId
        ? sessions[Math.min(sessionIndex, sessions.length - 1)].id
        : previous.activeSessionId;
      return { activeSessionId: nextActiveSessionId, sessions };
    });
  };

  const handleAppendChatMessage = (sessionId, message) => {
    setAssistantChatState((previous) => ({
      ...previous,
      sessions: previous.sessions
        .map((session) => {
          if (session.id !== sessionId) return session;
          const isFirstUserMessage = session.title === 'New discussion' && message.sender === 'user';
          const messageTitle = typeof message.text === 'string'
            ? message.text.trim().slice(0, 48)
            : '';
          return {
            ...session,
            title: isFirstUserMessage
              ? messageTitle || message.attachments?.[0]?.name || 'New discussion'
              : session.title,
            updatedAt: new Date().toISOString(),
            messages: [...session.messages, message]
          };
        })
        .sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt))
    }));
  };

  const handleUpdateChatMessage = (sessionId, messageId, updates) => {
    setAssistantChatState((previous) => ({
      ...previous,
      sessions: previous.sessions.map((session) => session.id !== sessionId
        ? session
        : {
            ...session,
            updatedAt: new Date().toISOString(),
            messages: session.messages.map((message) => (
              message.id === messageId ? { ...message, ...updates } : message
            ))
          })
    }));
  };

  const handleRemoveChatMessage = (sessionId, messageId) => {
    setAssistantChatState((previous) => ({
      ...previous,
      sessions: previous.sessions.map((session) => session.id !== sessionId
        ? session
        : {
            ...session,
            updatedAt: new Date().toISOString(),
            messages: session.messages.filter((message) => message.id !== messageId)
          })
    }));
  };

  const [notifications, setNotifications] = useState(() => {
    const stored = localStorage.getItem('aegis_notifications');
    if (!stored) return mockNotifications;
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Unable to restore saved notifications:', error);
      return mockNotifications;
    }
  });
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const [unreadMessageCount, setUnreadMessageCount] = useState(() => {
    const stored = localStorage.getItem('aegis_unread_messages');
    return stored === null ? 3 : Number(stored);
  });

  useEffect(() => {
    localStorage.setItem('aegis_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    setNotifications((previous) => {
      const next = [...previous];
      let changed = false;

      missions.forEach((mission) => {
        if (!mission.createdAt || !mission.dueDate || mission.status === 'status_completed') return;
        const start = new Date(mission.createdAt).getTime();
        const end = new Date(mission.dueDate).getTime();
        const now = Date.now();
        const duration = end - start;
        if (!Number.isFinite(duration) || duration <= 0) return;
        const remainingRatio = (end - now) / duration;
        if (remainingRatio > 0.10) return;

        const notificationId = `DEADLINE-10-${mission.id}`;
        if (next.some((notification) => notification.id === notificationId)) return;

        const remainingMinutes = Math.max(0, Math.ceil((end - now) / 60000));
        const remainingLabel = remainingMinutes >= 1440
          ? `${Math.ceil(remainingMinutes / 1440)} day(s)`
          : `${remainingMinutes} minute(s)`;
        next.unshift({
          id: notificationId,
          title: 'Mission deadline under 10%',
          message: `Mission ${mission.id} (${mission.targetOrg}) has less than 10% of its timeline remaining: ${remainingLabel} left.`,
          severity: 'severity_critical',
          timestamp: 'Just now',
          read: false,
          type: 'deadline',
          missionId: mission.id
        });
        changed = true;
      });

      return changed ? next : previous;
    });
  }, [missions]);

  useEffect(() => {
    localStorage.setItem('aegis_current_tab', currentTab);
  }, [currentTab]);

  useEffect(() => {
    if (currentTab !== 'projects') return;
    const seenIds = [...new Set([...seenMissionIds, ...missions.map((mission) => mission.id)])];
    if (seenIds.length !== seenMissionIds.length) {
      setSeenMissionIds(seenIds);
      localStorage.setItem('aegis_seen_missions', JSON.stringify(seenIds));
    }
  }, [currentTab, missions, seenMissionIds]);

  useLayoutEffect(() => {
    if (mainContentRef.current) mainContentRef.current.scrollTop = 0;
  }, [currentTab]);

  // Movable / Draggable AI Assistant state
  const [aiPos, setAiPos] = useState({ x: null, y: null });
  const [isAiDragging, setIsAiDragging] = useState(false);
  const dragMeta = useRef({ startX: 0, startY: 0, origX: 0, origY: 0, hasMoved: false });

  // Initialize movable position at bottom-right viewport after mount
  useEffect(() => {
    const initX = Math.max(16, window.innerWidth - 380);
    const initY = Math.max(16, window.innerHeight - 80);
    setAiPos({ x: initX, y: initY });

    const handleResize = () => {
      setAiPos((prev) => {
        if (prev.x === null) return prev;
        return {
          x: Math.min(prev.x, window.innerWidth - 220),
          y: Math.min(prev.y, window.innerHeight - 80)
        };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePointerDown = (e) => {
    // Only primary button
    if (e.button && e.button !== 0) return;
    setIsAiDragging(true);
    dragMeta.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: aiPos.x ?? (window.innerWidth - 380),
      origY: aiPos.y ?? (window.innerHeight - 80),
      hasMoved: false
    };

    const handlePointerMove = (moveEvt) => {
      const dx = moveEvt.clientX - dragMeta.current.startX;
      const dy = moveEvt.clientY - dragMeta.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragMeta.current.hasMoved = true;
      }
      const newX = Math.max(12, Math.min(window.innerWidth - 120, dragMeta.current.origX + dx));
      const newY = Math.max(12, Math.min(window.innerHeight - 70, dragMeta.current.origY + dy));
      setAiPos({ x: newX, y: newY });
    };

    const handlePointerUp = () => {
      setIsAiDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleFabClick = () => {
    if (!dragMeta.current.hasMoved) {
      setIsAiDrawerOpen(true);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#FFFFFF] text-sm font-medium text-slate-600 dark:bg-[#161F36] dark:text-slate-200">
        Checking your organization session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage error={authError} onRetry={retrySession} />;
  }

  // Handle switching to AI view or drawer with specific mission
  const handleOpenAiForMission = (missionId) => {
    setActiveMissionId(missionId);
    setIsAiDrawerOpen(true);
  };

  const handleLoadPromptToAi = (promptText) => {
    setPromptToLoadInAi(promptText);
    setCurrentTab('ai-assistant');
  };

  const handleAddToReport = (findingMsg) => {
    setCurrentTab('reports');
  };

  const handleOpenMissionDetails = (missionId) => {
    setActiveMissionId(missionId);
    setMissionInspectionRequest({ missionId, requestId: Date.now() });
    setCurrentTab('projects');
  };

  const handleNotificationNavigate = (notification) => {
    if (notification.standardId) {
      setStandardToOpen(notification.standardId);
      setCurrentTab('standards');
      return;
    }

    if (notification.destinationTab === 'reports') {
      if (notification.missionId) setActiveMissionId(notification.missionId);
      setCurrentTab('reports');
      return;
    }

    if (notification.missionId) {
      handleOpenMissionDetails(notification.missionId);
    }
  };

  const handleOpenSavedStandard = (standardId) => {
    const standardIds = {
      'ISO/IEC 27001:2022': 'fw_iso27001',
      'NIS2 Directive': 'fw_nis2',
      'PCI DSS': 'fw_pci_dss',
      DORA: 'fw_dora'
    };
    setStandardToOpen(standardIds[standardId] || standardId);
    setCurrentTab('standards');
  };

  const handleOpenSavedReport = (frameworkId) => {
    const frameworkIds = {
      'ISO/IEC 27001:2022': 'fw_iso27001',
      'NIS2 Directive': 'fw_nis2',
      'PCI DSS': 'fw_pci_dss',
      DORA: 'fw_dora'
    };
    const relatedMission = missions.find(
      (mission) => mission.framework === (frameworkIds[frameworkId] || frameworkId)
    );
    if (relatedMission) {
      setActiveMissionId(relatedMission.id);
      setCurrentTab('reports');
    }
  };

  const handleSidebarNavigation = (tab) => {
    if (tab === 'messages' && unreadMessageCount > 0) {
      setUnreadMessageCount(0);
      localStorage.setItem('aegis_unread_messages', '0');
    }
    setCurrentTab(tab);
  };

  return (
    <div className={`relative flex h-screen w-screen min-h-0 min-w-0 overflow-hidden bg-[#FFFFFF] text-slate-900 transition-colors dark:bg-[#161F36] dark:text-[#FFFFFF] ${sidebarSide === 'right' ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Collapsible Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={handleSidebarNavigation}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        sidebarWidth={sidebarWidth}
        onSidebarWidthChange={(width) => {
          setSidebarWidth(width);
          localStorage.setItem('aegis_sidebar_width', String(width));
        }}
        dockSide={sidebarSide}
        onDockSideChange={(side) => {
          setSidebarSide(side);
          localStorage.setItem('aegis_sidebar_side', side);
        }}
        unreadMessageCount={unreadMessageCount}
        unreadCount={unreadCount}
        projectCount={unseenMissionCount}
      />

      {/* Main Content Area */}
      <div className={`flex h-[calc(100vh-16px)] mt-2 mb-2 min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.08)] dark:border-[#2E3F6E] dark:bg-[#161F36] dark:shadow-[0_8px_30px_rgba(0,0,0,0.24)] ${
        sidebarSide === 'left' ? 'mr-2' : 'ml-2'
      }`}>
        {/* Top Header */}
        <Header
          missions={missions}
          activeMissionId={activeMissionId}
          setActiveMissionId={setActiveMissionId}
        />

        {/* Dashboard Body Viewport */}
        <main
          ref={mainContentRef}
          className={`min-h-0 flex-1 p-4 sm:p-6 lg:p-8 bg-slate-50/50 dark:bg-[#161F36]/80 ${
            ['ai-assistant', 'messages'].includes(currentTab) ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          <div className={`max-w-7xl mx-auto ${
            ['ai-assistant', 'messages'].includes(currentTab)
              ? 'flex h-full min-h-0 w-full flex-1 flex-col'
              : 'pb-16'
          }`}>
            {currentTab === 'projects' && (
              <ProjectsView
                missions={missions}
                setMissions={setMissions}
                activeMissionId={activeMissionId}
                setActiveMissionId={setActiveMissionId}
                onOpenAiForMission={handleOpenAiForMission}
                missionInspectionRequest={missionInspectionRequest}
                onMissionInspectionHandled={() => setMissionInspectionRequest(null)}
              />
            )}

            {currentTab === 'ai-assistant' && (
              <AiRiskAssistant
                missions={missions}
                activeMissionId={activeMissionId}
                initialPrompt={promptToLoadInAi}
                onAddToReport={handleAddToReport}
                chatSessions={assistantChatState.sessions}
                activeChatSession={activeChatSession}
                onCreateChatSession={handleCreateChatSession}
                onSelectChatSession={handleSelectChatSession}
                onRenameChatSession={handleRenameChatSession}
                onDeleteChatSession={handleDeleteChatSession}
                onAppendChatMessage={handleAppendChatMessage}
                onUpdateChatMessage={handleUpdateChatMessage}
                onRemoveChatMessage={handleRemoveChatMessage}
                chatPersistenceError={chatPersistenceError}
              />
            )}

            {currentTab === 'reports' && (
              <ReportsView
                missions={missions}
                activeMissionId={activeMissionId}
                setMissions={setMissions}
                onOpenMissionDetails={handleOpenMissionDetails}
              />
            )}

            {currentTab === 'standards' && (
              <StandardsView
                missions={missions}
                activeMissionId={activeMissionId}
                initialStandard={standardToOpen}
                onStandardSelected={() => setStandardToOpen(null)}
              />
            )}

            {currentTab === 'notes' && (
              <NotesView
                missions={missions}
                activeMissionId={activeMissionId}
              />
            )}

            {currentTab === 'saved' && (
              <SavedView
                onLoadPromptToAi={handleLoadPromptToAi}
                onOpenStandard={handleOpenSavedStandard}
                onOpenReport={handleOpenSavedReport}
              />
            )}

            {currentTab === 'messages' && (
              <MessagesView
                missions={missions}
                activeMissionId={activeMissionId}
              />
            )}

            {currentTab === 'notifications' && (
              <NotificationsView
                notifications={notifications}
                setNotifications={setNotifications}
                onNavigate={handleNotificationNavigate}
              />
            )}

            {currentTab === 'recycle-bin' && (
              <RecycleBinView />
            )}

            {currentTab === 'profile' && <ProfileView missions={missions} />}

            {currentTab === 'settings' && (
              <SettingsView />
            )}

            {currentTab === 'admin' && currentRoleKey === 'admin_pam' && (
              <AdminDashboard />
            )}
          </div>
        </main>
      </div>

      {/* Movable Floating AI Assistant FAB with spinning loop 3-word motivation notes */}
      {!isAiDrawerOpen && aiPos.x !== null && (
        <div 
          style={{ 
            left: `${aiPos.x}px`, 
            top: `${aiPos.y}px`,
            touchAction: 'none'
          }}
          className={`fixed z-40 flex items-center space-x-2 select-none ${
            isAiDragging ? 'cursor-grabbing opacity-90 scale-105' : 'cursor-grab'
          } transition-[transform,opacity] duration-100`}
          onPointerDown={handlePointerDown}
        >
          {/* Floating Action Button */}
          <button
            type="button"
            onClick={handleFabClick}
            className="relative p-3.5 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] text-[#BBE7FC] dark:text-[#212F52] shadow-enterprise border-2 border-[#BBE7FC] dark:border-[#212F52] hover:scale-105 active:scale-95 transition-all group focus:outline-none"
            title="Open AI Risk & Standards Assistant"
          >
            <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#212F52]" />
          </button>
        </div>
      )}

      {/* Slide-over Floating AI Risk Assistant Drawer (Accessible anywhere) */}
      {isAiDrawerOpen && (
        <>
          <button
            type="button"
            aria-label={t('close_ai_drawer')}
            className="fixed inset-0 z-40 cursor-default bg-black/10"
            onClick={() => setIsAiDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-slate-200 bg-white shadow-2xl animate-in slide-in-from-right duration-250 dark:border-[#2E3F6E] dark:bg-[#212F52] sm:w-[500px]">
            <AiRiskAssistant
              missions={missions}
              activeMissionId={activeMissionId}
              isDrawer={true}
              onCloseDrawer={() => setIsAiDrawerOpen(false)}
              onAddToReport={handleAddToReport}
              chatSessions={assistantChatState.sessions}
              activeChatSession={activeChatSession}
              onCreateChatSession={handleCreateChatSession}
              onSelectChatSession={handleSelectChatSession}
              onRenameChatSession={handleRenameChatSession}
              onDeleteChatSession={handleDeleteChatSession}
              onAppendChatMessage={handleAppendChatMessage}
              onUpdateChatMessage={handleUpdateChatMessage}
              onRemoveChatMessage={handleRemoveChatMessage}
              chatPersistenceError={chatPersistenceError}
            />
          </div>
        </>
      )}

    </div>
  );
}

export default App;
