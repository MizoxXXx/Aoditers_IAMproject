import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  X, 
  Key, 
  Copy, 
  Check, 
  ShieldCheck, 
  ShieldAlert, 
  FileCode, 
  Eye, 
  EyeOff 
} from 'lucide-react';

export const JwtModal = ({ isOpen, onClose }) => {
  const { decodedJwt, user, currentRole } = useAuth();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showRawSignature, setShowRawSignature] = useState(false);

  if (!isOpen) return null;

  const rawTokenSimulated = `eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImF1ZGl0LXNpZy0yMDI2In0.${btoa(JSON.stringify(decodedJwt))}.${
    showRawSignature 
      ? 'fK9a8B2nQ1pLxMz94vK0918xKldO193kd-1934kf9-8231jdlksd9-29184kldjskd9' 
      : '****************************************[SANITIZED_SIGNATURE]'
  }`;

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(decodedJwt, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] rounded-xl shadow-enterprise overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#2E3F6E] flex items-center justify-between bg-slate-50 dark:bg-[#161F36]">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-[#BBE7FC] dark:text-[#212F52]">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('keycloak_jwt_inspector')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('jwt_claims_info')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#2A3C68] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Key Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Algorithm &amp; Type
              </span>
              <div className="font-mono text-xs font-semibold text-slate-800 dark:text-white mt-1">
                RS256 &bull; JWT
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Active Keycloak Role
              </span>
              <div className="font-mono text-xs font-semibold text-[#212F52] dark:text-[#BBE7FC] mt-1 truncate">
                {currentRole.name}
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50/50 dark:bg-[#161F36]/60">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Security Clearance
              </span>
              <div className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {currentRole.clearance}
              </div>
            </div>
          </div>

          {/* Decoded Claims JSON */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center space-x-1.5">
                <FileCode className="w-3.5 h-3.5 text-[#212F52] dark:text-[#BBE7FC]" />
                <span>Parsed Payload Claims (JSON)</span>
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center space-x-1 px-2.5 py-1 rounded text-xs border border-slate-200 dark:border-[#2E3F6E] hover:bg-slate-100 dark:hover:bg-[#2A3C68] transition-colors text-slate-600 dark:text-slate-300"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-900 text-[#BBE7FC] text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed max-h-64 selection:bg-[#BBE7FC] selection:text-[#212F52]">
              {JSON.stringify(decodedJwt, null, 2)}
            </pre>
          </div>

          {/* Raw Encoded JWT Token (Sanitized Display) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Raw Encoded Bearer Token (Simulated)
              </span>
              <button
                type="button"
                onClick={() => setShowRawSignature(!showRawSignature)}
                className="flex items-center space-x-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showRawSignature ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showRawSignature ? 'Mask Secret' : 'Unmask Secret'}</span>
              </button>
            </div>
            <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#161F36] border border-slate-200 dark:border-[#2E3F6E] text-xs font-mono text-slate-700 dark:text-slate-300 break-all select-all">
              {rawTokenSimulated}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] flex items-center justify-between">
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Cryptographically signed with Keycloak Realm Private Key</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#212F52] text-white dark:bg-[#BBE7FC] dark:text-[#212F52] text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
