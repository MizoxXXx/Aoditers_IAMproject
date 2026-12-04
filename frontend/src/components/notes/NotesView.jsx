import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  PenTool, 
  Edit3, 
  Tag, 
  Trash2, 
  Plus, 
  Download, 
  RotateCcw, 
  Check, 
  Layers, 
  FolderKanban,
  FileText,
  Search,
  Paintbrush,
  Eraser
} from 'lucide-react';
import { mockFieldNotes } from '../../data/mockData';

export const NotesView = ({ missions, activeMissionId }) => {
  const { currentRole, user } = useAuth();
  const { t } = useLanguage();

  const [notes, setNotes] = useState(() => {
    const stored = localStorage.getItem('aegis_field_notes');
    if (!stored) return mockFieldNotes;
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Unable to restore saved notes:', error);
      return mockFieldNotes;
    }
  });
  const [storageError, setStorageError] = useState('');
  const [selectedMissionFilter, setSelectedMissionFilter] = useState(activeMissionId || 'all');
  const [selectedTagFilter, setSelectedTagFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New Note Modal / Input
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteMission, setNewNoteMission] = useState(activeMissionId || missions[0]?.id);
  const [newNoteTags, setNewNoteTags] = useState(['#AccessControl']);
  const [newNoteContent, setNewNoteContent] = useState('');

  // Digital Pencil Canvas State
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pencilColor, setPencilColor] = useState('#61AFEF');
  const [pencilWidth, setPencilWidth] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [sketchSavedNotification, setSketchSavedNotification] = useState(false);
  const [contextDetails, setContextDetails] = useState(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectionStart, setSelectionStart] = useState(null);
  const [selectionEnd, setSelectionEnd] = useState(null);

  const availableTags = [
    '#AccessControl',
    '#DataProtection',
    '#AdminAccess',
    '#BackupVerification',
    '#NetworkSegmentation',
    '#NIS2_Article21'
  ];

  useEffect(() => {
    try {
      localStorage.setItem('aegis_field_notes', JSON.stringify(notes));
      setStorageError('');
    } catch (error) {
      console.error('Unable to save notes to this browser:', error);
      setStorageError('Your browser could not save this note. Try removing a large sketch or freeing browser storage.');
    }
  }, [notes]);

  // Setup Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  // Helper to calculate exact 1:1 canvas coordinates irrespective of responsive scaling
  const getCanvasCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCanvasCoordinates(e);

    if (selectionMode) {
      setSelectionStart({ x, y });
      setSelectionEnd({ x, y });
      setIsDrawing(true);
      return;
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCanvasCoordinates(e);

    if (selectionMode) {
      setSelectionEnd({ x, y });
      return;
    }

    ctx.lineWidth = isEraser ? eraserThickness : pencilWidth;
    ctx.strokeStyle = isEraser ? '#FFFFFF' : pencilColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Canvas height extension state
  const [canvasHeight, setCanvasHeight] = useState(1000);
  const [canvasWidth, setCanvasWidth] = useState(2400);
  const [eraserThickness, setEraserThickness] = useState(36);

  const extendCanvasHeight = () => {
    setCanvasHeight((prev) => prev + 800);
    setCanvasWidth((prev) => prev + 800);
  };

  // Wire recycle bin deletion with 3-hour lockout
  const { deleteItemToRecycleBin } = useAuth();
  const handleDeleteNote = (note) => {
    const assignedMission = missions.find((mission) => mission.id === note.missionId) || null;
    const success = deleteItemToRecycleBin(note, 'Field Note', 'Moved from Notepad', assignedMission);
    if (success) {
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const saveCanvasSketchAsNote = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportContext = exportCanvas.getContext('2d');
    exportContext.fillStyle = '#FFFFFF';
    exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportContext.drawImage(canvas, 0, 0);
    const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.75);

    const sketchNote = {
      id: `NOTE-${Date.now()}`,
      missionId: newNoteMission || missions[0].id,
      title: `Digital Stylus Topology Sketch (${new Date().toLocaleTimeString()})`,
      author: user.fullName,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      tags: ['#NetworkSegmentation', '#AccessControl'],
      content: 'Digital hand-drawn diagram capturing physical network boundary, jump host isolation, and perimeter firewall traversal.',
      sketchUrl: dataUrl,
      pencilColor,
      pencilWidth
    };

    setNotes((previous) => [sketchNote, ...previous]);
    setSketchSavedNotification(true);
    setTimeout(() => setSketchSavedNotification(false), 2500);
  };

  const handleCreateNote = (e) => {
    e.preventDefault();
    if (!newNoteTitle.trim() || !newNoteContent.trim()) return;

    const note = {
      id: `NOTE-${Date.now()}`,
      missionId: newNoteMission,
      title: newNoteTitle.trim(),
      author: user.fullName,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      tags: newNoteTags,
      content: newNoteContent.trim()
    };

    setNotes((previous) => [note, ...previous]);
    setNewNoteTitle('');
    setNewNoteContent('');
    setIsCreatingNote(false);
  };

  const toggleTagSelection = (tag) => {
    if (newNoteTags.includes(tag)) {
      setNewNoteTags(newNoteTags.filter((t) => t !== tag));
    } else {
      setNewNoteTags([...newNoteTags, tag]);
    }
  };


  // Filter notes
  const filteredNotes = notes.filter((n) => {
    const matchesMission = selectedMissionFilter === 'all' || n.missionId === selectedMissionFilter;
    const matchesTag = selectedTagFilter === 'all' || n.tags.includes(selectedTagFilter);
    const matchesSearch = 
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesMission && matchesTag && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <PenTool className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('notes_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('notes_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreatingNote(!isCreatingNote)}
          className="px-4 py-2 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] text-xs font-semibold hover:opacity-90 transition-opacity flex items-center space-x-1.5 shadow-subtle"
        >
          <Plus className="w-4 h-4" />
          <span>{t('new_note')}</span>
        </button>
      </div>

      {/* Digital Pencil Scratchpad (Canvas for Tablet & Stylus) */}
      {storageError && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
          {storageError}
        </div>
      )}
      <div className="p-5 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#2E3F6E]">
          <div>
            <div className="flex items-center space-x-2">
              <Edit3 className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Pencil Scratchpad
              </h2>
            </div>
          </div>

          {/* Canvas Controls */}
          <div className="flex items-center space-x-2">
            {/* Color Palette */}
            <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-[#161F36] p-1 rounded-lg border border-slate-200 dark:border-[#2E3F6E]">
              {[
                { color: '#61AFEF', name: 'One Dark Blue' },
                { color: '#0284C7', name: 'Cyan' },
                { color: '#059669', name: 'Mint' },
                { color: '#DC2626', name: 'Alert Red' },
                { color: '#0F172A', name: 'Black' }
              ].map((c) => (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => {
                    setPencilColor(c.color);
                    setIsEraser(false);
                  }}
                  className={`w-5 h-5 rounded-full border transition-transform ${
                    pencilColor === c.color && !isEraser ? 'scale-125 ring-2 ring-slate-400' : ''
                  }`}
                  style={{ backgroundColor: c.color }}
                  title={c.name}
                />
              ))}
            </div>

            {/* Eraser Tool with Thicker Size */}
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setIsEraser(!isEraser)}
                className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center space-x-1 transition-all ${
                  isEraser
                    ? 'bg-amber-500/20 text-amber-600 border-amber-500/40 ring-1 ring-amber-400'
                    : 'border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F36]'
                }`}
                title="Thick Eraser"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="text-[10px] hidden sm:inline">Thick Eraser</span>
              </button>

              {isEraser && (
                <select
                  value={eraserThickness}
                  onChange={(e) => setEraserThickness(Number(e.target.value))}
                  className="px-1.5 py-1 text-[10px] rounded border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-800 dark:text-white"
                >
                  <option value={20}>20px</option>
                  <option value={36}>36px</option>
                  <option value={60}>60px</option>
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectionMode((current) => !current);
                setIsEraser(false);
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition ${
                selectionMode
                  ? 'border-[#61AFEF] bg-blue-50 text-[#212F52] ring-1 ring-[#61AFEF] dark:bg-[#161F36] dark:text-[#BBE7FC]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[#2E3F6E] dark:text-slate-300 dark:hover:bg-[#161F36]'
              }`}
              title="Select a rectangular zone without changing the drawing"
            >
              Select zone
            </button>

            {/* Extend Canvas Height Button */}
            <button
              type="button"
              onClick={extendCanvasHeight}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161F36] text-xs font-medium transition-colors"
              title="Add more drawing space"
            >
              <span>+ Add more space</span>
            </button>

            {/* Erase Everything */}
            <button
              type="button"
              onClick={clearCanvas}
              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-[10px] font-bold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/30"
              title="Erase everything from the scratchpad"
            >
              Erase everything
            </button>

            {/* Attach / Save Sketch */}
            <button
              type="button"
              onClick={saveCanvasSketchAsNote}
              className="px-3 py-1.5 rounded-lg bg-[#D4FAF5] dark:bg-[#161F36] border border-[#BBE7FC] dark:border-[#2E3F6E] text-[#212F52] dark:text-[#BBE7FC] text-xs font-bold hover:bg-[#BBE7FC]/50 transition-colors flex items-center space-x-1.5"
            >
              {sketchSavedNotification ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Download className="w-3.5 h-3.5" />}
              <span>{sketchSavedNotification ? 'Attached!' : 'Save Sketch'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable & Extendible HTML5 Canvas Surface */}
        <div
          className="mt-3 relative w-full max-h-[70vh] min-h-[320px] overflow-auto bg-white rounded-lg border border-slate-300 dark:border-[#2E3F6E] cursor-crosshair"
          onContextMenu={(event) => {
            event.preventDefault();
            setContextDetails({ type: 'scratchpad' });
          }}
        >
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="touch-none"
            style={{ width: `${canvasWidth}px`, height: `${canvasHeight}px` }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          {selectionMode && selectionStart && selectionEnd && (
            <div
              className="pointer-events-none absolute border-2 border-dashed border-blue-500 bg-blue-400/10"
              style={{
                left: `${Math.min(selectionStart.x, selectionEnd.x)}px`,
                top: `${Math.min(selectionStart.y, selectionEnd.y)}px`,
                width: `${Math.abs(selectionEnd.x - selectionStart.x)}px`,
                height: `${Math.abs(selectionEnd.y - selectionStart.y)}px`
              }}
            />
          )}
        </div>
      </div>

      {/* Note Creation Form (Accordion) */}
      {isCreatingNote && (
        <form
          onSubmit={handleCreateNote}
          className="p-5 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise space-y-4 text-xs animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#2E3F6E]/40">
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
              {t('new_note')}
            </h3>
            <button
              type="button"
              onClick={() => setIsCreatingNote(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Note Title:
              </label>
              <input
                type="text"
                required
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="e.g., AD Kerberos Ticket Expiry Walkthrough"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Linked Audit Mission:
              </label>
              <select
                value={newNoteMission}
                onChange={(e) => setNewNoteMission(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
              >
                {missions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} - {m.targetOrg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tag Selector */}
          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
              Control Item Tags:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const isSelected = newNoteTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTagSelection(tag)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${
                      isSelected
                        ? 'bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-bold'
                        : 'bg-slate-100 dark:bg-[#161F36] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2E3F6E]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
              Field Notes &amp; Technical Observations:
            </label>
            <textarea
              required
              rows={4}
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              placeholder="Record physical inspection remarks, interview transcripts, or control gaps..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end space-x-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold hover:opacity-90"
            >
              Save Note
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search Bar for Notes */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes by keyword or control finding..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>

        <select
          value={selectedMissionFilter}
          onChange={(e) => setSelectedMissionFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white focus:outline-none"
        >
          <option value="all">All Missions</option>
          {missions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id}
            </option>
          ))}
        </select>

        <select
          value={selectedTagFilter}
          onChange={(e) => setSelectedTagFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white focus:outline-none"
        >
          <option value="all">All Tags</option>
          {availableTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            onContextMenu={(event) => {
              event.preventDefault();
              setContextDetails({ type: 'note', item: note });
            }}
            className="p-5 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[11px] font-bold text-[#212F52] dark:text-[#BBE7FC] px-2 py-0.5 rounded bg-[#BBE7FC]/20 dark:bg-[#161F36]">
                  {note.missionId}
                </span>
                <span className="text-[10px] text-slate-400">{note.date}</span>
              </div>

              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {note.title}
              </h3>

              <div className="flex flex-wrap gap-1 mt-2">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-[#161F36] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2E3F6E]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed whitespace-pre-line">
                {note.content}
              </p>

              {/* Render sketch image preview if available */}
              {note.sketchUrl && (
                <div className="mt-3 p-2 bg-slate-50 dark:bg-white rounded-lg border border-slate-200 overflow-hidden">
                  <img
                    src={note.sketchUrl}
                    alt="Digital Canvas Drawing"
                    className="w-full max-h-40 object-contain"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#2E3F6E]/40 flex items-center justify-between text-[11px] text-slate-400">
              <span>Author: {note.author}</span>
              <button
                type="button"
                onClick={() => handleDeleteNote(note)}
                className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                title="Move note to Recycle Bin"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {contextDetails && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setContextDetails(null)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setContextDetails(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="notepad-item-details-title"
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#2E3F6E] dark:bg-[#212F52]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="notepad-item-details-title" className="text-sm font-bold text-slate-900 dark:text-white">
                {contextDetails.type === 'note' ? 'Note details' : 'Scratchpad details'}
              </h2>
              <button
                type="button"
                onClick={() => setContextDetails(null)}
                className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                Close
              </button>
            </div>
            {contextDetails.type === 'note' ? (
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                <p><strong>Title:</strong> {contextDetails.item.title}</p>
                <p><strong>Mission:</strong> {contextDetails.item.missionId}</p>
                <p><strong>Author:</strong> {contextDetails.item.author}</p>
                <p><strong>Date:</strong> {contextDetails.item.date}</p>
                <p>
                  <strong>Tags:</strong> {contextDetails.item.tags.join(', ')}
                </p>
                <div className="flex items-center gap-2">
                  <strong>Used color:</strong>
                  {contextDetails.item.pencilColor ? (
                    <>
                      <span
                        aria-label={`Color ${contextDetails.item.pencilColor}`}
                        className="h-4 w-4 rounded-full border border-slate-400"
                        style={{ backgroundColor: contextDetails.item.pencilColor }}
                      />
                      <span>{contextDetails.item.pencilColor} · {contextDetails.item.pencilWidth}px</span>
                    </>
                  ) : (
                    <span>Not a canvas sketch</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                <p><strong>Active tool:</strong> {isEraser ? 'Eraser' : 'Pencil'}</p>
                <div className="flex items-center gap-2">
                  <strong>Color:</strong>
                  {isEraser ? <span>Canvas background</span> : (
                    <>
                      <span
                        aria-label={`Color ${pencilColor}`}
                        className="h-4 w-4 rounded-full border border-slate-400"
                        style={{ backgroundColor: pencilColor }}
                      />
                      <span>{pencilColor} · {pencilWidth}px</span>
                    </>
                  )}
                </div>
                {isEraser && <p><strong>Eraser size:</strong> {eraserThickness}px</p>}
                <p><strong>Canvas size:</strong> {canvasWidth} × {canvasHeight}px (expandable)</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
