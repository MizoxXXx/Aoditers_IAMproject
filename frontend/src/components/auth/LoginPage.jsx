import React from 'react';
import { ArrowRight, Globe, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

export const LoginPage = ({ error, onRetry }) => {
  const { startLogin } = useAuth();
  const { lang, toggleLanguage } = useLanguage();
  const { toggleTheme, isDark } = useTheme();

  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-[#FFFFFF] text-slate-800 transition-colors duration-200 dark:bg-[#161F36] dark:text-[#FFFFFF]">
      <header className="flex h-12 w-full items-center justify-between border-b border-slate-200 bg-white/80 px-5 backdrop-blur-md dark:border-[#2E3F6E]/60 dark:bg-[#212F52]/60">
        <div className="flex items-center space-x-3">
          <img
            src="/Aoditers_logo.png"
            alt="Aoditers.iccn"
            className="h-7 w-7 rounded-lg object-contain shadow-subtle"
          />
          <span className="text-base font-extrabold tracking-tight text-[#212F52] dark:text-white">
            Aoditers.iccn
          </span>
        </div>
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-200"
          >
            <Globe className="mr-1.5 inline h-3.5 w-3.5" />
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 dark:border-[#2E3F6E] dark:bg-[#212F52] dark:text-slate-200"
          >
            {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-500" />}
          </button>
        </div>
      </header>

      <main className="flex items-center justify-center overflow-y-auto px-4 py-8">
        <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#212F52]">
          <img
            src="/Aoditers_logo.png"
            alt=""
            className="mx-auto mb-4 h-12 w-12 rounded-xl object-contain"
          />
          <ShieldCheck className="mx-auto mb-3 h-6 w-6 text-emerald-600 dark:text-[#BBE7FC]" />
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in to Aoditers.iccn
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            Continue securely with your organization account. Your credentials are verified by Keycloak.
          </p>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-left text-sm text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
              <p>{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 font-semibold underline"
              >
                Retry session check
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={startLogin}
            className="mt-6 flex w-full items-center justify-center space-x-2 rounded-lg bg-[#212F52] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2A3C68] dark:bg-[#BBE7FC] dark:text-[#212F52] dark:hover:bg-[#D4FAF5]"
          >
            <span>Continue to sign in</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Password resets and account access are managed by your organization in Keycloak.
            Guest observer accounts must be provisioned by an administrator. Google sign-in requires separate Keycloak setup.
          </p>
        </section>
      </main>
    </div>
  );
};
