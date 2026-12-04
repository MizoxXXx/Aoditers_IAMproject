import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { 
  Settings, 
  Cpu, 
  Save, 
  Check, 
  Globe, 
  Sun, 
  Moon,
  ShieldCheck,
  Eye,
  EyeOff,
  Link2,
} from 'lucide-react';

export const SettingsView = () => {
  const { t, lang, setLang } = useLanguage();
  const { themeMode, setThemeMode } = useTheme();
  const { user, updateUserProfile } = useAuth();

  // AI assistant settings
  const [ollamaUrl, setOllamaUrl] = useState(
    () => localStorage.getItem('aegis_ollama_endpoint') || 'http://localhost:11434'
  );
  const [defaultModel, setDefaultModel] = useState(
    () => localStorage.getItem('aegis_ollama_model') || 'llama3.2:3b'
  );
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [publicProfile, setPublicProfile] = useState(
    () => localStorage.getItem('aegis_profile_public') !== 'false'
  );
  const [profileLinks, setProfileLinks] = useState({
    githubUrl: user.githubUrl || '',
    linkedinUrl: user.linkedinUrl || '',
    instagramUrl: user.instagramUrl || '',
    portfolioUrl: user.portfolioUrl || ''
  });
  const handleSaveSettings = (e) => {
    e.preventDefault();
    localStorage.setItem('aegis_ollama_endpoint', ollamaUrl);
    localStorage.setItem('aegis_ollama_model', defaultModel);
    localStorage.setItem('aegis_profile_public', String(publicProfile));
    updateUserProfile(profileLinks);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <Settings className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('settings_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('settings_subtitle')}
          </p>
        </div>

        {savedSuccess && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center space-x-1.5 animate-in fade-in">
            <Check className="w-4 h-4 text-emerald-500" />
            <span>{t('settings_saved')}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#212F52]">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 dark:border-[#2E3F6E]/70">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#212F52] dark:bg-[#161F36] dark:text-[#BBE7FC]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Profile visibility</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Choose whether other users on this audit domain can open your public profile.
              </p>
            </div>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPublicProfile(true)}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                publicProfile
                  ? 'border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-400 dark:border-emerald-500/60 dark:bg-emerald-950/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-[#2E3F6E]'
              }`}
            >
              <Eye className="mt-0.5 h-4 w-4 text-emerald-600" />
              <span>
                <span className="block text-xs font-bold text-slate-900 dark:text-white">Public within the domain</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">Visible to authenticated workspace users.</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPublicProfile(false)}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                !publicProfile
                  ? 'border-[#61AFEF] bg-blue-50/70 ring-1 ring-[#61AFEF] dark:bg-[#161F36]'
                  : 'border-slate-200 hover:border-slate-300 dark:border-[#2E3F6E]'
              }`}
            >
              <EyeOff className="mt-0.5 h-4 w-4 text-slate-500" />
              <span>
                <span className="block text-xs font-bold text-slate-900 dark:text-white">Private profile</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">Hide profile shortcuts from other users.</span>
              </span>
            </button>
          </div>
          <div className="border-t border-slate-100 px-5 py-4 dark:border-[#2E3F6E]/70">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Link2 className="h-4 w-4" />
              Media and profile shortcuts
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['githubUrl', 'GitHub'],
                ['linkedinUrl', 'LinkedIn'],
                ['instagramUrl', 'Instagram'],
                ['portfolioUrl', 'Portfolio / website']
              ].map(([field, label]) => (
                <label key={field} className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {label}
                  <input
                    type="url"
                    value={profileLinks[field]}
                    onChange={(event) => setProfileLinks((previous) => ({ ...previous, [field]: event.target.value }))}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#61AFEF] focus:ring-2 focus:ring-[#61AFEF]/20 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
        {/* Platform Display & Localization */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise space-y-4 text-xs">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center space-x-2">
            <Globe className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>Platform Localization &amp; Theme</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Language:
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                Theme:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon }
                ].map((th) => {
                  const Icon = th.icon;
                  const isSelected = themeMode === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setThemeMode(th.id)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
                        isSelected
                          ? 'bg-[#212F52] text-white dark:bg-[#BBE7FC] dark:text-[#212F52] border-transparent ring-1 ring-[#212F52] dark:ring-[#BBE7FC]'
                          : 'border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{th.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Section: Ollama Local Agent Parameters */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
              <span>{t('sec_ai')}</span>
            </h2>
            <span className="font-mono text-[10px] text-cyan-600 dark:text-[#BBE7FC] bg-[#BBE7FC]/20 px-2 py-0.5 rounded border border-[#BBE7FC]/40">
              Available on this device
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                {t('ollama_endpoint')}:
              </label>
              <input
                type="url"
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                {t('ollama_default_model')}:
              </label>
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="llama3.2:3b">llama3.2:3b</option>
                <option value="mistral:7b">mistral:7b</option>
                <option value="qwen2.5-coder">qwen2.5-coder</option>
                <option value="deepseek-r1:8b">deepseek-r1:8b</option>
              </select>
            </div>

          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold text-xs hover:opacity-90 transition-opacity flex items-center space-x-2 shadow-subtle"
          >
            <Save className="w-4 h-4" />
            <span>{t('save_settings')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
