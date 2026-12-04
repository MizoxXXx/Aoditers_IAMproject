import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  MessageSquare, 
  Send, 
  Hash, 
  Pin,
  Star,
  Reply,
  Trash2,
  X,
  Paperclip,
  FileText,
} from 'lucide-react';
import { mockMessages } from '../../data/mockData';

export const MessagesView = ({ missions, activeMissionId }) => {
  const { currentRole, currentRoleKey, user } = useAuth();
  const { t } = useLanguage();

  const [messages, setMessages] = useState(() => {
    const stored = localStorage.getItem('aegis_messages');
    if (!stored) return mockMessages;
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Unable to restore saved messages:', error);
      return mockMessages;
    }
  });
  const [selectedChannel, setSelectedChannel] = useState('channel_technical');
  const [selectedMission, setSelectedMission] = useState(activeMissionId || missions[0]?.id);
  const [newMessage, setNewMessage] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [messageMenu, setMessageMenu] = useState(null);
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [messageError, setMessageError] = useState('');
  const attachmentInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('aegis_messages', JSON.stringify(messages));
    } catch (error) {
      console.error('Unable to persist audit messages:', error);
      setMessageError(t('message_storage_error'));
    }
  }, [messages, t]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() && pendingAttachments.length === 0) return;

    const reply = replyTarget ? {
      id: replyTarget.id,
      author: replyTarget.author,
      content: replyTarget.content
    } : undefined;
    const msg = {
      id: `MSG-${Date.now().toString().slice(-4)}`,
      missionId: selectedMission,
      author: `${user.fullName} (${currentRole.name})`,
      role: currentRoleKey,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      content: newMessage.trim(),
      attachments: pendingAttachments,
      ...(reply ? { replyTo: reply } : {})
    };

    const updatedMessages = [...messages, msg];
    try {
      localStorage.setItem('aegis_messages', JSON.stringify(updatedMessages));
    } catch (error) {
      console.error('Unable to save audit message and attachments:', error);
      setMessageError(t('message_storage_error'));
      return;
    }
    setMessages(updatedMessages);
    setNewMessage('');
    setReplyTarget(null);
    setPendingAttachments([]);
    setMessageError('');
  };

  const handleAttachmentSelection = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    const allowedExtensions = new Set([
      'jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
      'txt', 'md', 'csv', 'json'
    ]);
    const unsupported = files.find((file) => !allowedExtensions.has(file.name.split('.').pop().toLowerCase()));
    if (unsupported) {
      setMessageError(`${t('message_attachment_unsupported')} ${unsupported.name}`);
      return;
    }
    const tooLarge = files.find((file) => file.size > 500 * 1024);
    if (tooLarge) {
      setMessageError(`${t('message_attachment_too_large')} ${tooLarge.name}`);
      return;
    }
    if (pendingAttachments.length + files.length > 4) {
      setMessageError(t('message_attachment_limit'));
      return;
    }
    if ([...pendingAttachments, ...files].reduce((total, file) => total + file.size, 0) > 1200 * 1024) {
      setMessageError(t('message_attachment_total_limit'));
      return;
    }

    try {
      const additions = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({
          id: globalThis.crypto?.randomUUID?.() || `attachment-${Date.now()}-${file.name}`,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          dataUrl: String(reader.result)
        });
        reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
        reader.readAsDataURL(file);
      })));
      setPendingAttachments((previous) => [...previous, ...additions]);
      setMessageError('');
    } catch (error) {
      console.error('Unable to read selected audit message attachment:', error);
      setMessageError(error.message || t('message_attachment_read_error'));
    }
  };

  const openMessageMenu = (event, messageId) => {
    event.preventDefault();
    const menuWidth = 176;
    const menuHeight = 176;
    const x = Number.isFinite(event.clientX) ? event.clientX : 0;
    const y = Number.isFinite(event.clientY) ? event.clientY : 0;
    setMessageMenu({
      messageId,
      x: Math.max(8, Math.min(x, window.innerWidth - menuWidth - 8)),
      y: Math.max(8, Math.min(y, window.innerHeight - menuHeight - 8))
    });
  };

  useEffect(() => {
    if (!messageMenu) return undefined;
    const closeMenu = () => setMessageMenu(null);
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu();
    };
    window.addEventListener('click', closeMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', closeMenu);
    };
  }, [messageMenu]);

  const toggleMessageFlag = (messageId, flag) => {
    setMessages((previous) => previous.map((message) => message.id === messageId
      ? { ...message, [flag]: !message[flag] }
      : message));
    setMessageMenu(null);
  };

  const filteredMessages = messages
    .filter((m) => m.missionId === selectedMission)
    .sort((left, right) => Number(Boolean(right.isPinned)) - Number(Boolean(left.isPinned)));
  const selectedReply = replyTarget && messages.find((message) => message.id === replyTarget.id);

  return (
    <div className="flex h-full min-h-0 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <MessageSquare className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('messages_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('messages_subtitle')}
          </p>
        </div>

      </div>

      {/* Main Messages Container */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#212F52] lg:grid-cols-4 lg:grid-rows-1">
        {/* Left Sidebar: Mission Channels */}
        <div className="max-h-56 overflow-y-auto border-b border-slate-200 bg-slate-50/70 p-3 dark:border-[#2E3F6E] dark:bg-[#161F36]/60 lg:col-span-1 lg:max-h-none lg:border-b-0 lg:border-r">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Target Mission Channel
            </span>
            <div className="mt-2 space-y-1">
              {missions.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedMission(m.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex flex-col ${
                    selectedMission === m.id
                      ? 'bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold'
                      : 'hover:bg-slate-200/60 dark:hover:bg-[#2A3C68] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="font-mono text-[11px]">{m.id}</span>
                  <span className="truncate text-[10px] opacity-80">{m.targetOrg}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Audit Focus Channel
            </span>
            <div className="mt-2 space-y-1">
              {[
                { id: 'channel_general', label: t('channel_general') },
                { id: 'channel_technical', label: t('channel_technical') },
                { id: 'channel_findings', label: t('channel_findings') }
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChannel(c.id)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center space-x-2 ${
                    selectedChannel === c.id
                      ? 'bg-slate-200 dark:bg-[#2A3C68] font-bold text-slate-900 dark:text-white'
                      : 'hover:bg-slate-100 dark:hover:bg-[#161F36] text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Hash className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Area: Messages Thread & Composer */}
        <div className="flex min-h-0 flex-col lg:col-span-3">
          {/* Thread Header */}
          <div className="p-3.5 border-b border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="font-mono font-bold text-xs text-[#212F52] dark:text-[#BBE7FC]">
                {selectedMission}
              </span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-xs font-semibold text-slate-800 dark:text-white">
                {t(selectedChannel)}
              </span>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {filteredMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
                <p>No messages recorded for mission {selectedMission}.</p>
                <p className="text-[11px] text-slate-400 mt-1">Start a conversation about this audit below.</p>
              </div>
            ) : (
              filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  onContextMenu={(event) => openMessageMenu(event, msg.id)}
                  className="p-4 rounded-xl border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/40 space-y-2 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {msg.author}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#BBE7FC]/30 text-[#212F52] dark:text-[#BBE7FC]">
                        {msg.id}
                      </span>
                      {msg.isPinned && <Pin aria-label={t('message_pinned')} className="w-3 h-3 text-blue-600 dark:text-blue-300" />}
                      {msg.isStarred && <Star aria-label={t('message_starred')} className="w-3 h-3 fill-amber-400 text-amber-500" />}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {msg.timestamp}
                    </span>
                  </div>

                  {msg.replyTo && (
                    <div className="border-l-2 border-blue-400 pl-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold">{msg.replyTo.author}</span>
                      <p className="truncate">{msg.replyTo.content}</p>
                    </div>
                  )}
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    {msg.content}
                  </p>
                  {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.attachments.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={attachment.dataUrl}
                          download={attachment.name}
                          className="flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-2 text-[10px] text-slate-700 hover:bg-slate-100 dark:border-[#2E3F6E] dark:bg-[#212F52]/70 dark:text-slate-200 dark:hover:bg-[#2A3C68]"
                        >
                          {attachment.type?.startsWith('image/')
                            ? <img src={attachment.dataUrl} alt="" className="h-9 w-9 rounded object-cover" />
                            : <FileText className="h-4 w-4 shrink-0" />}
                          <span className="max-w-48 truncate">{attachment.name}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Composer Box */}
          <div className="shrink-0 border-t border-slate-200 bg-slate-50 p-3 dark:border-[#2E3F6E] dark:bg-[#161F36]">
            {selectedReply && (
              <div className="mb-2 flex items-start justify-between rounded-lg border-l-2 border-blue-500 bg-blue-50 px-3 py-2 text-[11px] dark:bg-blue-950/30">
                <div className="min-w-0">
                  <span className="font-semibold text-blue-800 dark:text-blue-200">
                    {t('replying_to')} {selectedReply.author}
                  </span>
                  <p className="truncate text-slate-600 dark:text-slate-300">{selectedReply.content}</p>
                </div>
                <button
                  type="button"
                  aria-label={t('cancel_reply')}
                  onClick={() => setReplyTarget(null)}
                  className="ml-2 rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {pendingAttachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingAttachments.map((attachment) => (
                  <div key={attachment.id} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] dark:border-[#2E3F6E] dark:bg-[#212F52]">
                    {attachment.type.startsWith('image/')
                      ? <img src={attachment.dataUrl} alt="" className="h-8 w-8 rounded object-cover" />
                      : <FileText className="h-4 w-4 text-slate-500" />}
                    <span className="max-w-32 truncate">{attachment.name}</span>
                    <button
                      type="button"
                      aria-label={`${t('remove_attachment')} ${attachment.name}`}
                      onClick={() => setPendingAttachments((previous) => previous.filter((item) => item.id !== attachment.id))}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#2A3C68]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {messageError && (
              <p role="alert" className="mb-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
                {messageError}
              </p>
            )}
            <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
              <input
                ref={attachmentInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.csv,.json"
                className="hidden"
                onChange={handleAttachmentSelection}
              />
              <button
                type="button"
                aria-label={t('attach_message_files')}
                title={t('attach_message_files_hint')}
                onClick={() => attachmentInputRef.current?.click()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-200 dark:hover:bg-[#2A3C68]"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={t('type_message_placeholder')}
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-[#2E3F6E] bg-white dark:bg-[#212F52] text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-[#212F52] dark:focus:ring-[#BBE7FC]"
              />
              <button
                type="submit"
                disabled={!newMessage.trim() && pendingAttachments.length === 0}
                className="px-4 py-2.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold text-xs hover:opacity-90 transition-opacity flex items-center space-x-1.5 flex-shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('send_message')}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
      {messageMenu && (
        <div
          role="menu"
          aria-label={t('message_actions')}
          onClick={(event) => event.stopPropagation()}
          style={{ left: messageMenu.x, top: messageMenu.y }}
          className="fixed z-50 min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-[#2E3F6E] dark:bg-[#1B2745]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => toggleMessageFlag(messageMenu.messageId, 'isPinned')}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2A3C68]"
          >
            <Pin className="h-3.5 w-3.5" /> {t(messages.find((message) => message.id === messageMenu.messageId)?.isPinned ? 'unpin_message' : 'pin_message')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => toggleMessageFlag(messageMenu.messageId, 'isStarred')}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2A3C68]"
          >
            <Star className="h-3.5 w-3.5" /> {t(messages.find((message) => message.id === messageMenu.messageId)?.isStarred ? 'unstar_message' : 'star_message')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = messages.find((message) => message.id === messageMenu.messageId);
              if (target) setReplyTarget({ id: target.id });
              setMessageMenu(null);
            }}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#2A3C68]"
          >
            <Reply className="h-3.5 w-3.5" /> {t('reply_message')}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const messageId = messageMenu.messageId;
              setMessages((previous) => previous.filter((message) => message.id !== messageId));
              setReplyTarget((target) => target?.id === messageId ? null : target);
              setMessageMenu(null);
            }}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" /> {t('remove_message')}
          </button>
        </div>
      )}
    </div>
  );
};
