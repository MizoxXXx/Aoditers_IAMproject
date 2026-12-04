import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  Bookmark, 
  Search, 
  Copy, 
  Check, 
  Sparkles, 
  FileText,
  ExternalLink,
  BookOpenCheck
} from 'lucide-react';
import { mockSavedBaselines } from '../../data/mockData';

export const SavedView = ({ onLoadPromptToAi, onOpenStandard, onOpenReport }) => {
  const { currentRole } = useAuth();
  const { t } = useLanguage();

  const [savedItems, setSavedItems] = useState(mockSavedBaselines);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const filteredItems = savedItems.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <Bookmark className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('saved_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('saved_subtitle')}
          </p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-subtle flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Category Filter Pills */}
        <div className="flex items-center space-x-2 w-full md:w-auto">
          {[
            { id: 'all', label: 'All Saved' },
            { id: 'Standard Baselines', label: t('tab_baselines') },
            { id: 'Ollama Prompts', label: t('tab_prompts') }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeCategory === cat.id
                  ? 'bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52]'
                  : 'bg-slate-100 dark:bg-[#161F36] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#2A3C68]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('search_saved')}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid of Saved Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="p-5 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-[#161F36] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3F6E]">
                  {item.category}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{item.updatedAt}</span>
              </div>

              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {item.name}
              </h3>

              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {item.description}
              </p>

              {/* If prompt text exists */}
              {item.promptText && (
                <div className="mt-3 p-3 rounded-lg bg-slate-900 text-[#BBE7FC] font-mono text-[11px] leading-normal border border-slate-800">
                  {item.promptText}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#2E3F6E]/40 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-mono">
                {item.framework || `${item.itemsCount || 0} Controls`}
              </span>

              <div className="flex items-center space-x-2">
                {item.category === 'Standard Baselines' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenStandard?.(item.framework)}
                      className="px-2.5 py-1 rounded bg-[#D4FAF5] dark:bg-[#212F52] border border-[#BBE7FC] dark:border-[#2E3F6E] text-[#212F52] dark:text-[#BBE7FC] hover:opacity-80 text-xs font-bold flex items-center space-x-1 transition-colors"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5" />
                      <span>Open standard</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReport?.(item.framework)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-[#2E3F6E] hover:bg-slate-100 dark:hover:bg-[#2A3C68] text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center space-x-1 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Open report</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy(item.promptText || item.description, item.id)}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-[#2E3F6E] hover:bg-slate-100 dark:hover:bg-[#161F36] text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center space-x-1 transition-colors"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === item.id ? 'Copied' : t('copy_baseline')}</span>
                </button>

                {item.promptText && onLoadPromptToAi && (
                  <button
                    type="button"
                    onClick={() => onLoadPromptToAi(item.promptText)}
                    className="px-2.5 py-1 rounded bg-[#D4FAF5] dark:bg-[#161F36] border border-[#BBE7FC] dark:border-[#2E3F6E] text-[#212F52] dark:text-[#BBE7FC] hover:bg-[#BBE7FC]/50 text-xs font-bold flex items-center space-x-1 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('use_in_assistant')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
