import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { 
  Globe, 
  Sun, 
  Moon, 
  ChevronDown, 
  LogOut, 
  UserCheck, 
  Layers
} from 'lucide-react';

export const Header = ({ 
  missions, 
  activeMissionId, 
  setActiveMissionId
}) => {
  const { user, currentRole, logout } = useAuth();
  const { t, lang, toggleLanguage } = useLanguage();
  const { toggleTheme, isDark } = useTheme();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMissionSelectOpen, setIsMissionSelectOpen] = useState(false);
  const profileRef = useRef(null);
  const missionRef = useRef(null);

  const activeMission = missions.find(m => m.id === activeMissionId);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
      if (missionRef.current && !missionRef.current.contains(e.target)) {
        setIsMissionSelectOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 w-full h-16 bg-[#FFFFFF] dark:bg-[#212F52] border-b border-slate-200 dark:border-[#2E3F6E] px-4 sm:px-6 flex items-center justify-between transition-colors shadow-subtle">
      {/* Left: Clean Mission ID Selector (Name removed from header as requested) */}
      <div className="flex items-center space-x-3">
        <div className="relative" ref={missionRef}>
          <button
            type="button"
            onClick={() => setIsMissionSelectOpen(!isMissionSelectOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
          >
            <Layers className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
            <span className="font-mono text-xs font-bold text-slate-800 dark:text-[#FFFFFF]">
              {activeMission ? activeMission.id : 'All Missions'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300 ml-1" />
          </button>

          {/* Mission Dropdown */}
          {isMissionSelectOpen && (
            <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise py-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  setActiveMissionId(null);
                  setIsMissionSelectOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-[#BBE7FC]/20 dark:hover:bg-[#161F36] transition-colors ${
                  !activeMissionId ? 'bg-[#BBE7FC]/30 dark:bg-[#161F36] font-semibold text-[#212F52] dark:text-[#BBE7FC]' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>All Missions</span>
              </button>
              {missions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveMissionId(m.id);
                    setIsMissionSelectOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-[#BBE7FC]/20 dark:hover:bg-[#161F36] transition-colors ${
                    activeMissionId === m.id ? 'bg-[#BBE7FC]/30 dark:bg-[#161F36] font-semibold text-[#212F52] dark:text-[#BBE7FC]' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="font-mono font-semibold">{m.id}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{m.complianceScore}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2.5 sm:space-x-3.5">
        {/* Language Switcher */}
        <button
          onClick={toggleLanguage}
          type="button"
          className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A3C68] text-xs font-semibold transition-colors"
          title="Switch Language"
        >
          <Globe className="w-3.5 h-3.5 text-[#212F52] dark:text-[#BBE7FC]" />
          <span>{lang.toUpperCase()}</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          type="button"
          className="p-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
          title={t('toggle_theme')}
        >
          {isDark ? (
            <Moon className="w-4 h-4 text-[#BBE7FC]" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500" />
          )}
        </button>

        {/* User Profile Menu (Role switcher REMOVED - users cannot switch user without signing in) */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center space-x-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors"
          >
            <div className="w-7 h-7 rounded-md bg-[#212F52] dark:bg-[#BBE7FC] text-[#BBE7FC] dark:text-[#212F52] font-bold text-xs flex items-center justify-center">
              {user.fullName ? user.fullName.charAt(0) : 'A'}
            </div>

            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-800 dark:text-[#FFFFFF] leading-tight">
                {user.fullName ? user.fullName.split(',')[0] : 'Auditor'}
              </span>
            </div>

            <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
          </button>

          {/* Profile Dropdown */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-[#2E3F6E]/50">
                <div className="font-semibold text-xs text-slate-900 dark:text-[#FFFFFF]">
                  {user.fullName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {user.email}
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={logout}
                  className="w-full text-left px-4 py-2 text-xs flex items-center space-x-2 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('logout')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
