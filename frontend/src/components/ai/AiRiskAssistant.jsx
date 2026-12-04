import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  Sparkles, // allowlist icon for AI assistant
  Mic, 
  MicOff, 
  ArrowUp, 
  Copy, 
  Check, 
  Cpu, 
  FileText, 
  X,
  Plus,
  Pencil,
  Save,
  Pin,
  Star,
  Reply,
  Trash2
} from 'lucide-react';
import { formatAssistantText } from '../../utils/formatAssistantText';

const normalizeModelName = (name) => String(name || '').trim().toLowerCase().replace(/:latest$/, '');

export const AiRiskAssistant = ({ 
  missions, 
  activeMissionId, 
  isDrawer = false, 
  onCloseDrawer = null,
  onAddToReport = null,
  chatSessions = [],
  activeChatSession,
  onCreateChatSession,
  onSelectChatSession,
  onRenameChatSession,
  onDeleteChatSession,
  onAppendChatMessage,
  onUpdateChatMessage,
  onRemoveChatMessage,
  chatPersistenceError = ''
}) => {
  const { currentRole, currentRoleKey } = useAuth();
  const { t, lang } = useLanguage();

  const [selectedModel, setSelectedModel] = useState(
    () => localStorage.getItem('aegis_ollama_model') || 'llama3.2:3b'
  );
  const [ollamaEndpoint, setOllamaEndpoint] = useState(
    () => localStorage.getItem('aegis_ollama_endpoint') || 'http://localhost:11434'
  );
  const [ollamaStatus, setOllamaStatus] = useState('checking');
  const [modelError, setModelError] = useState('');
  const [copyError, setCopyError] = useState('');
  const [inputQuery, setInputQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [replyTarget, setReplyTarget] = useState(null);
  const [messageMenu, setMessageMenu] = useState(null);
  const [isRenamingSession, setIsRenamingSession] = useState(false);
  const [sessionTitleDraft, setSessionTitleDraft] = useState('');
  const [confirmSessionDelete, setConfirmSessionDelete] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const speechRecognitionRef = useRef(null);
  const voiceTranscriptRef = useRef('');
  const voiceBaseTextRef = useRef('');
  const voiceErrorReportedRef = useRef(false);

  const activeMission = missions.find(m => m.id === activeMissionId) || missions[0];

  const messages = activeChatSession?.messages || [];
  const activeChatSessionId = activeChatSession?.id;

  const messagesContainerRef = useRef(null);
  const promptInputRef = useRef(null);
  const speechRecognitionSupported = typeof window !== 'undefined'
    && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const voiceAvailable = ollamaStatus === 'running' && speechRecognitionSupported && !isAnalyzing;

  useEffect(() => {
    setReplyTarget(null);
    setMessageMenu(null);
    setIsRenamingSession(false);
    setConfirmSessionDelete(false);
    if (!activeChatSessionId) {
      setInputQuery('');
      return;
    }
    try {
      setInputQuery(localStorage.getItem(`aegis_ai_draft_${activeChatSessionId}`) || '');
    } catch (error) {
      console.error('Unable to restore assistant draft:', error);
    }
  }, [activeChatSessionId]);

  useEffect(() => {
    setSessionTitleDraft(activeChatSession?.title || '');
  }, [activeChatSessionId, activeChatSession?.title]);

  useEffect(() => () => {
    speechRecognitionRef.current?.abort?.();
  }, []);

  useEffect(() => {
    if (isRecording && ollamaStatus !== 'running') {
      speechRecognitionRef.current?.stop();
      setIsRecording(false);
      setVoiceError(t('voice_requires_running_model'));
    }
  }, [isRecording, ollamaStatus, t]);

  useEffect(() => {
    let active = true;
    const checkModel = async () => {
      try {
        const endpoint = ollamaEndpoint.replace(/\/+$/, '');
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 5000);
        let tagsResponse;
        let runningResponse;
        try {
          [tagsResponse, runningResponse] = await Promise.all([
            fetch(`${endpoint}/api/tags`, { cache: 'no-store', signal: controller.signal }),
            fetch(`${endpoint}/api/ps`, { cache: 'no-store', signal: controller.signal })
          ]);
        } finally {
          window.clearTimeout(timeoutId);
        }
        if (!tagsResponse.ok || !runningResponse.ok) {
          const response = !tagsResponse.ok ? tagsResponse : runningResponse;
          throw new Error(`Ollama returned HTTP ${response.status}.`);
        }
        const [tags, runningModels] = await Promise.all([
          tagsResponse.json(),
          runningResponse.json()
        ]);
        const normalizedSelectedModel = normalizeModelName(selectedModel);
        const installed = (tags.models || []).some((model) =>
          normalizeModelName(model.name || model.model) === normalizedSelectedModel
        );
        const running = (runningModels.models || []).some((model) =>
          normalizeModelName(model.name || model.model) === normalizedSelectedModel
        );
        if (active) {
          setOllamaStatus(running ? 'running' : installed ? 'ready' : 'missing');
          setModelError(installed ? '' : `Model "${selectedModel}" is not installed. Run "ollama pull ${selectedModel}" and check the selected model.`);
        }
      } catch (error) {
        if (active) {
          setOllamaStatus('unavailable');
          const detail = error.name === 'AbortError' ? 'request timed out' : error.message;
          setModelError(`Cannot reach Ollama at ${ollamaEndpoint}: ${detail}. Check that Ollama is running and allows this app's browser origin.`);
        }
      }
    };

    setOllamaStatus('checking');
    setModelError('');
    checkModel();
    const intervalId = window.setInterval(checkModel, 15000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkModel();
    };
    window.addEventListener('focus', checkModel);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkModel);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [ollamaEndpoint, selectedModel]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isAnalyzing]);

  const toggleVoiceRecording = () => {
    if (isRecording) {
      speechRecognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    if (ollamaStatus !== 'running') {
      setVoiceError(t('voice_requires_running_model'));
      return;
    }
    if (!speechRecognitionSupported) {
      setVoiceError(t('voice_unsupported'));
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    speechRecognitionRef.current = recognition;
    voiceTranscriptRef.current = '';
    voiceBaseTextRef.current = inputQuery.trim();
    voiceErrorReportedRef.current = false;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    setVoiceError('');
    recognition.onstart = () => setIsRecording(true);
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .join('')
        .trim();
      if (!transcript) return;
      voiceTranscriptRef.current = transcript;
      const combinedText = [voiceBaseTextRef.current, transcript].filter(Boolean).join(' ');
      setInputQuery(combinedText);
      if (activeChatSessionId) {
        try {
          localStorage.setItem(`aegis_ai_draft_${activeChatSessionId}`, combinedText);
        } catch (error) {
          console.error('Unable to save assistant voice draft:', error);
        }
      }
    };
    recognition.onerror = (event) => {
      voiceErrorReportedRef.current = true;
      setIsRecording(false);
      setVoiceError(event.error === 'no-speech'
        ? t('voice_no_speech')
        : event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? t('voice_permission_denied')
          : `${t('voice_recognition_failed')} (${event.error || 'unknown error'})`);
    };
    recognition.onend = () => {
      setIsRecording(false);
      if (!voiceTranscriptRef.current && !voiceErrorReportedRef.current) {
        setVoiceError(t('voice_no_speech'));
      }
      speechRecognitionRef.current = null;
    };
    try {
      recognition.start();
    } catch (error) {
      speechRecognitionRef.current = null;
      setIsRecording(false);
      setVoiceError(`${t('voice_recognition_failed')} (${error.message})`);
    }
  };

  const handleMessageContextMenu = (event, message) => {
    event.preventDefault();
    const maxX = Math.max(8, window.innerWidth - 200);
    const maxY = Math.max(8, window.innerHeight - 190);
    const x = Number.isFinite(event.clientX) ? event.clientX : 8;
    const y = Number.isFinite(event.clientY) ? event.clientY : 8;
    setMessageMenu({
      message,
      x: Math.max(8, Math.min(x, maxX)),
      y: Math.max(8, Math.min(y, maxY))
    });
  };

  const handleReply = (message) => {
    setReplyTarget(message);
    setMessageMenu(null);
    promptInputRef.current?.focus();
  };

  const handleToggleMessageFlag = (message, flag) => {
    onUpdateChatMessage?.(activeChatSessionId, message.id, { [flag]: !message[flag] });
    setMessageMenu(null);
  };

  const handleRemoveMessage = (message) => {
    onRemoveChatMessage?.(activeChatSessionId, message.id);
    setMessageMenu(null);
  };

  const handleSendQuery = async (textToSend) => {
    const query = textToSend || inputQuery;
    if (!query.trim() || !activeChatSessionId) return;
    if (ollamaStatus !== 'running' && ollamaStatus !== 'ready') {
      setModelError(
        ollamaStatus === 'checking'
          ? 'Checking Ollama model status. Please try again in a moment.'
          : modelError || `Model "${selectedModel}" is unavailable. Check your Ollama setup and try again.`
      );
      return;
    }

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: query,
      replyTo: replyTarget ? {
        id: replyTarget.id,
        sender: replyTarget.sender,
        text: replyTarget.text
      } : null
    };

    const requestSessionId = activeChatSessionId;
    const previousMessages = messages;
    onAppendChatMessage(requestSessionId, userMsg);
    setInputQuery('');
    setReplyTarget(null);
    try {
      localStorage.removeItem(`aegis_ai_draft_${requestSessionId}`);
    } catch (error) {
      console.error('Unable to clear assistant draft:', error);
    }
    setIsAnalyzing(true);
    setModelError('');
    try {
      const endpoint = ollamaEndpoint.replace(/\/+$/, '');
      const response = await fetch(`${endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          stream: false,
          messages: [
            {
              role: 'system',
              content: `You are a security audit assistant for ${activeMission.targetOrg}. Focus on security verification and cite relevant ISO/IEC 27001:2022 controls when applicable. Distinguish evidence from assumptions.`
            },
            ...previousMessages.map((message) => ({
              role: message.sender === 'assistant' ? 'assistant' : 'user',
              content: [
                message.replyTo
                  ? `Replying to ${message.replyTo.sender === 'assistant' ? 'assistant' : 'auditor'}: "${message.replyTo.text}"`
                  : '',
                message.text || ''
              ].filter(Boolean).join('\n\n'),
            })),
            {
              role: 'user',
              content: [
                replyTarget ? `Replying to ${replyTarget.sender === 'assistant' ? 'assistant' : 'auditor'}: "${replyTarget.text}"` : '',
                query
              ].filter(Boolean).join('\n\n'),
            }
          ]
        })
      });
      const result = await response.json();
      if (!response.ok || result.error) {
        throw new Error(result.error || `Ollama returned HTTP ${response.status}.`);
      }
      const responseText = result.message?.content;
      if (!responseText) {
        throw new Error('Ollama returned an empty response.');
      }
      setOllamaStatus('running');
      setModelError('');
      onAppendChatMessage(requestSessionId, {
        id: Date.now() + 1,
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: responseText
      });
    } catch (error) {
      setModelError(`AI request failed: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyMessage = async (text, index) => {
    try {
      await navigator.clipboard.writeText(formatAssistantText(text));
      setCopyError('');
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (error) {
      console.error('Unable to copy the assistant response:', error);
      setCopyError('The response could not be copied. Check your browser clipboard permissions.');
    }
  };

  return (
    <div className={`flex min-h-0 flex-col bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden ${
      isDrawer ? 'h-full border-none shadow-none rounded-none' : 'h-full flex-1'
    }`}>
      {/* Top Header */}
      <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center space-x-3">
          <div className="p-2 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-[#BBE7FC] dark:text-[#212F52]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('ai_title')}
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#D4FAF5] dark:bg-[#212F52] text-[#212F52] dark:text-[#D4FAF5] border border-[#BBE7FC] dark:border-[#2E3F6E]">
                Security
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeMission.id} &bull; {activeMission.targetOrg}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md border text-[11px] font-mono ${
            ollamaStatus === 'running' || ollamaStatus === 'ready'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : ollamaStatus === 'checking'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
                : 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400'
          }`}>
            <Cpu className="w-3.5 h-3.5" />
            <span>{ollamaStatus === 'running' ? 'Running' : ollamaStatus === 'ready' ? 'Ready' : ollamaStatus === 'checking' ? 'Checking' : ollamaStatus === 'missing' ? 'Model missing' : 'Unavailable'}</span>
            <span className="font-bold">{selectedModel}</span>
          </div>

          {isDrawer && onCloseDrawer && (
            <button
              onClick={onCloseDrawer}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#2A3C68] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <label htmlFor={`chat-session-${isDrawer ? 'drawer' : 'page'}`} className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t('chat_sessions')}
          </label>
          {isRenamingSession ? (
            <form
              className="flex min-w-0 flex-1 items-center gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                if (!sessionTitleDraft.trim()) return;
                onRenameChatSession?.(activeChatSessionId, sessionTitleDraft);
                setIsRenamingSession(false);
              }}
            >
              <input
                autoFocus
                aria-label={t('chat_session_name')}
                value={sessionTitleDraft}
                maxLength={80}
                onChange={(event) => setSessionTitleDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setSessionTitleDraft(activeChatSession?.title || '');
                    setIsRenamingSession(false);
                  }
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100"
              />
              <button
                type="submit"
                aria-label={t('save_chat_session_name')}
                disabled={!sessionTitleDraft.trim()}
                className="rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100 dark:hover:bg-[#2A3C68]"
              >
                <Save className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={t('auth_cancel')}
                onClick={() => {
                  setSessionTitleDraft(activeChatSession?.title || '');
                  setIsRenamingSession(false);
                }}
                className="rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100 dark:hover:bg-[#2A3C68]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <select
              id={`chat-session-${isDrawer ? 'drawer' : 'page'}`}
              aria-label={t('chat_sessions')}
              value={activeChatSessionId || ''}
              onChange={(event) => onSelectChatSession?.(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100"
            >
              {chatSessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.title} · {session.messages.length} {t('chat_message_count')}
                </option>
              ))}
            </select>
          )}
          {!isRenamingSession && (
            <>
              <button
                type="button"
                aria-label={t('rename_chat_session')}
                title={t('rename_chat_session')}
                disabled={!activeChatSession}
                onClick={() => {
                  setSessionTitleDraft(activeChatSession?.title || '');
                  setIsRenamingSession(true);
                  setConfirmSessionDelete(false);
                }}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100 dark:hover:bg-[#2A3C68]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={t('delete_chat_session')}
                title={t('delete_chat_session')}
                disabled={!activeChatSession}
                onClick={() => setConfirmSessionDelete(true)}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-900/60 dark:bg-[#212F52] dark:text-red-300 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setConfirmSessionDelete(false);
              onCreateChatSession?.();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-100 dark:hover:bg-[#2A3C68]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('new_chat_session')}</span>
          </button>
          {confirmSessionDelete && (
            <div className="flex w-full items-center justify-end gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs dark:border-red-900/60 dark:bg-red-950/20">
              <span className="mr-auto text-red-800 dark:text-red-200">{t('confirm_delete_chat_session')}</span>
              <button
                type="button"
                onClick={() => setConfirmSessionDelete(false)}
                className="rounded-md px-2.5 py-1.5 text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-[#2A3C68]"
              >
                {t('auth_cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteChatSession?.(activeChatSessionId);
                  setConfirmSessionDelete(false);
                  setIsRenamingSession(false);
                }}
                className="rounded-md bg-red-600 px-2.5 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                {t('delete_chat_session')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Messages Stream */}
      <div ref={messagesContainerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
        {chatPersistenceError && (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
            {chatPersistenceError}
          </div>
        )}
        {modelError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
            {modelError}
          </div>
        )}
        {voiceError && (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
            {voiceError}
          </div>
        )}
        {copyError && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
            {copyError}
          </div>
        )}
        {messages.length === 0 && (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Ask a question about this security audit to start.
          </p>
        )}
        {messages.map((msg, index) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              onContextMenu={(event) => handleMessageContextMenu(event, msg)}
            >
              <div className="flex items-center space-x-2 mb-1 px-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isUser ? currentRole.name : `Ollama (${selectedModel})`}
                </span>
                <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                {msg.pinned && <Pin aria-label="Pinned message" className="h-3 w-3 fill-current text-blue-500" />}
                {msg.starred && <Star aria-label="Starred message" className="h-3 w-3 fill-current text-amber-500" />}
              </div>

              <div
                className={`max-w-[92%] sm:max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#212F52] text-white dark:bg-[#BBE7FC] dark:text-[#212F52] rounded-br-xs font-medium'
                    : 'bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E] text-slate-800 dark:text-slate-100 rounded-bl-xs'
                }`}
              >
                {msg.replyTo && (
                  <blockquote className="mb-2 border-l-2 border-current/40 pl-2 text-[10px] opacity-75">
                    Reply to {msg.replyTo.sender === 'assistant' ? 'assistant' : 'your message'}: {msg.replyTo.text}
                  </blockquote>
                )}
                <div className="whitespace-pre-wrap">{isUser ? msg.text : formatAssistantText(msg.text)}</div>
                {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {msg.attachments.map((attachment) => (
                      <div key={attachment.id} className="max-w-full">
                        {attachment.dataUrl ? (
                          <a href={attachment.dataUrl} target="_blank" rel="noreferrer" aria-label={`Open ${attachment.name}`}>
                            <img
                              src={attachment.dataUrl}
                              alt={attachment.name}
                              className="max-h-40 max-w-48 rounded-lg border border-slate-300 object-contain dark:border-[#3E4451]"
                            />
                          </a>
                        ) : (
                          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white/70 px-2.5 py-2 text-[10px] dark:border-[#3E4451] dark:bg-[#212F52]/70">
                            <FileText className="h-4 w-4 shrink-0" />
                            <span className="max-w-48 truncate">{attachment.name}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!isUser && (
                  <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.text, index)}
                        className="flex items-center space-x-1 px-2 py-0.5 rounded text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#2A3C68] transition-colors"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {onAddToReport && (
                        <button
                          type="button"
                          onClick={() => onAddToReport(msg)}
                          className="flex items-center space-x-1 px-2 py-0.5 rounded bg-[#BBE7FC]/30 text-[#212F52] dark:text-[#BBE7FC] hover:bg-[#BBE7FC]/50 transition-colors font-medium"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{t('export_to_report')}</span>
                        </button>
                      )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading / Generating State */}
        {isAnalyzing && (
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-slate-50 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E] w-fit">
            <div className="flex space-x-1">
              <div className="w-2 h-2 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] animate-bounce" />
              <div className="w-2 h-2 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] animate-bounce [animation-delay:0.2s]" />
              <div className="w-2 h-2 rounded-full bg-[#212F52] dark:bg-[#BBE7FC] animate-bounce [animation-delay:0.4s]" />
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-300 font-mono">
              {t('ollama_waiting')} {selectedModel}...
            </span>
          </div>
        )}

      </div>

      {messageMenu && (
        <>
          <button
            type="button"
            aria-label="Close message options"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setMessageMenu(null)}
          />
          <div
            role="menu"
            aria-label="Message options"
            style={{ left: messageMenu.x, top: messageMenu.y }}
            className="fixed z-50 min-w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-[#3E4451] dark:bg-[#21252B]"
          >
            <button type="button" role="menuitem" onClick={() => handleReply(messageMenu.message)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2C313A]">
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
            <button type="button" role="menuitem" onClick={() => handleToggleMessageFlag(messageMenu.message, 'pinned')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2C313A]">
              <Pin className="h-3.5 w-3.5" /> {messageMenu.message.pinned ? 'Unpin message' : 'Pin message'}
            </button>
            <button type="button" role="menuitem" onClick={() => handleToggleMessageFlag(messageMenu.message, 'starred')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2C313A]">
              <Star className="h-3.5 w-3.5" /> {messageMenu.message.starred ? 'Remove star' : 'Star message'}
            </button>
            <button type="button" role="menuitem" onClick={() => handleRemoveMessage(messageMenu.message)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
              <Trash2 className="h-3.5 w-3.5" /> Remove message
            </button>
          </div>
        </>
      )}

      {/* Voice-to-Text Visual Recording Indicator */}
      {isRecording && (
        <div className="shrink-0 px-4 py-2 bg-red-500/10 border-t border-red-500/30 flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-xs font-semibold text-red-600 dark:text-red-400">
              {t('voice_input_active')}
            </span>
          </div>
          <span className="text-[11px] text-red-500 font-mono">{t('voice_stop_hint')}</span>
        </div>
      )}

      {/* Input Box & Voice Button */}
      <div className="shrink-0 p-3 sm:p-4 border-t border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36]">
        {replyTarget && (
          <div className="mb-2 flex items-start justify-between gap-3 rounded-lg border-l-2 border-blue-500 bg-blue-50 px-3 py-2 text-xs dark:bg-blue-950/30">
            <div className="min-w-0">
              <p className="font-semibold text-blue-800 dark:text-blue-200">Replying to {replyTarget.sender === 'assistant' ? 'assistant' : 'your message'}</p>
              <p className="truncate text-blue-700 dark:text-blue-300">{replyTarget.text}</p>
            </div>
            <button type="button" aria-label="Cancel reply" onClick={() => setReplyTarget(null)} className="rounded p-1 text-blue-700 hover:bg-blue-100 dark:text-blue-200 dark:hover:bg-blue-900/50">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendQuery();
          }}
          className="flex items-center space-x-2"
        >
          {/* Mic Button for Hands-free On-site Auditing Notes */}
          <button
            type="button"
            onClick={toggleVoiceRecording}
            disabled={!voiceAvailable && !isRecording}
            aria-label={isRecording ? t('voice_stop') : voiceAvailable ? t('voice_input_idle') : ollamaStatus !== 'running' ? t('voice_requires_running_model') : t('voice_unsupported')}
            className={`p-2.5 rounded-lg border transition-all flex items-center justify-center flex-shrink-0 ${
              isRecording
                ? 'bg-red-500 text-white border-red-600 ring-2 ring-red-400 animate-pulse'
                : 'border-slate-300 dark:border-[#2E3F6E] bg-white dark:bg-[#212F52] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A3C68] disabled:cursor-not-allowed disabled:opacity-40'
            }`}
            title={isRecording ? t('voice_stop') : voiceAvailable ? t('voice_input_idle') : ollamaStatus !== 'running' ? t('voice_requires_running_model') : t('voice_unsupported')}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Text Input */}
          <input
            ref={promptInputRef}
            type="text"
            value={inputQuery}
            onChange={(event) => {
              const draft = event.target.value;
              setInputQuery(draft);
              setVoiceError('');
              if (!activeChatSessionId) return;
              try {
                localStorage.setItem(`aegis_ai_draft_${activeChatSessionId}`, draft);
              } catch (error) {
                console.error('Unable to save assistant draft:', error);
              }
            }}
            placeholder={t('ai_input_placeholder')}
            disabled={isAnalyzing}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#2E3F6E] bg-white dark:bg-[#212F52] text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-[#212F52] dark:focus:ring-[#BBE7FC]"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputQuery.trim() || isAnalyzing}
            aria-label={t('send_prompt')}
            title={t('send_prompt')}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#212F52] text-white transition-colors hover:bg-[#2A3C68] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#BBE7FC] dark:text-[#212F52] dark:hover:bg-[#D4FAF5]"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
