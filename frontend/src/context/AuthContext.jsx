import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentSession, getCsrfToken } from '../services/authService';

const AuthContext = createContext();

const defaultUser = {
  fullName: 'Youssef El Amrani',
  email: 'youssef.marabit@aoditers.iccn',
  username: 'youssef.mrbt',
  jobTitle: 'Audit Lead',
  department: 'Cybersecurity and Digital Infrastructure',
  phone: '+212 6 12 34 56 78',
  bio: 'Moroccan lead information-security auditor focused on NIS2 compliance and zero-trust verification.',
  timezone: 'UTC+01:00 (Paris / Brussels / CET)',
  organization: 'Aoditers.iccn',
  certifications: ['CISA #49102', 'ISO/IEC 27001 Lead Auditor', 'NIS2 Lead Assessor'],
  mfaType: 'Hardware FIDO2 Security Key',
  ipAddress: 'Encrypted Internal Node',
  sessionId: 'sess-aoditers-892401'
};

const legacyProfileNames = new Set([
  'Alexandre Dupont, CISA',
  'Dr. Sarah Lin, CISSP',
  'Marc Vasseur, QSA',
  'يوسف المرابط'
]);

const restoreProfile = () => {
  const stored = localStorage.getItem('aegis_user_profile');
  if (!stored) return defaultUser;
  try {
    const parsed = JSON.parse(stored);
    const merged = { ...defaultUser, ...parsed };
    if (legacyProfileNames.has(merged.fullName)
      || ['alex.dupont', 'sarah.lin', 'marc.vasseur'].includes(merged.username)) {
      const migrated = { ...merged, ...defaultUser };
      localStorage.setItem('aegis_user_profile', JSON.stringify(migrated));
      return migrated;
    }
    return merged;
  } catch (error) {
    console.error('Unable to restore saved profile:', error);
    return defaultUser;
  }
};

const initialRecycleBin = [{
  id: 'REC-001',
  title: 'Old Datacenter Topology Draft 2025',
  type: 'Note',
  originalId: 'NOTE-OLD-01',
  deletedAt: '2026-10-26 14:10',
  deletedTimestamp: Date.now() - 3600000 * 2.5,
  reason: 'Reason not recorded for this older item.',
  removedBy: 'Not recorded',
  seen: false,
  data: { content: 'Archived preliminary rack inspection notes.' }
}];

const WORK_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const WORK_SESSION_EXPIRY_KEY = 'aegis_work_session_expires_at';
const WORK_SESSION_REQUESTS_KEY = 'aegis_work_session_requests';
const getWorkSessionExpiryKey = (userId) => `${WORK_SESSION_EXPIRY_KEY}:${userId || 'default'}`;

const loadWorkSessionRequests = () => {
  try {
    const stored = localStorage.getItem(WORK_SESSION_REQUESTS_KEY);
    const requests = stored ? JSON.parse(stored) : [];
    return Array.isArray(requests) ? requests : [];
  } catch (error) {
    console.error('Unable to restore work-session extension requests:', error);
    return [];
  }
};

const readOrCreateWorkSessionExpiry = (userId) => {
  try {
    const userExpiryKey = getWorkSessionExpiryKey(userId);
    const userStoredExpiry = localStorage.getItem(userExpiryKey);
    const storedExpiry = Number(userStoredExpiry || (userId === defaultUser.username
      ? localStorage.getItem(WORK_SESSION_EXPIRY_KEY)
      : null));
    if (Number.isFinite(storedExpiry) && storedExpiry > 0) {
      if (!userStoredExpiry) localStorage.setItem(userExpiryKey, String(storedExpiry));
      return storedExpiry;
    }

    const expiry = Date.now() + 27740 * 1000;
    localStorage.setItem(userExpiryKey, String(expiry));
    return expiry;
  } catch (error) {
    console.error('Unable to restore work-session deadline:', error);
    return Date.now() + 27740 * 1000;
  }
};

const ROLE_DEFINITIONS = {
  admin_pam: {
    key: 'admin_pam',
    name: 'Administrator',
    badgeClass: 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600',
    clearance: 'Tier-0 Master Custodian',
    canSignOff: true,
    canUpload: true,
    canAccessPam: true,
    canManageUsers: true,
    readOnly: false
  },
  auditor_lead: {
    key: 'auditor_lead',
    name: 'Lead Auditor',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30',
    clearance: 'Lead Audit Authority',
    canSignOff: true,
    canUpload: true,
    canAccessPam: false,
    canManageUsers: false,
    readOnly: false
  },
  auditor_staff: {
    key: 'auditor_staff',
    name: 'Staff Auditor',
    badgeClass: 'bg-[#BBE7FC]/40 text-[#212F52] dark:text-[#BBE7FC] border border-[#BBE7FC]/60',
    clearance: 'Operational Auditor',
    canSignOff: false,
    canUpload: true,
    canAccessPam: false,
    canManageUsers: false,
    readOnly: false
  },
  third_party_auditor: {
    key: 'third_party_auditor',
    name: 'External Assessor',
    badgeClass: 'bg-slate-200 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600',
    clearance: 'Restricted External Assessor',
    canSignOff: false,
    canUpload: false,
    canAccessPam: false,
    canManageUsers: false,
    readOnly: true
  },
  guest_observer: {
    key: 'guest_observer',
    name: 'Audited Guest (Observer)',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    clearance: 'Guest Observation & Process Confirmation',
    canSignOff: false,
    canUpload: false,
    canAccessPam: false,
    canManageUsers: false,
    readOnly: true,
    isGuest: true
  }
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authRetryCount, setAuthRetryCount] = useState(0);
  const [currentRoleKey, setCurrentRoleKey] = useState('auditor_staff');
  const authProvider = 'keycloak';

  // Active User Profile
  const [user, setUser] = useState(restoreProfile);
  
  // Persist the absolute deadline so sleep, shutdown, and browser closure count toward elapsed time.
  const [workSessionExpiresAt, setWorkSessionExpiresAt] = useState(
    () => readOrCreateWorkSessionExpiry(user.username)
  );
  const [workSessionTtl, setWorkSessionTtl] = useState(() => (
    Math.max(0, Math.ceil((readOrCreateWorkSessionExpiry(user.username) - Date.now()) / 1000))
  ));
  const [isSessionWarning, setIsSessionWarning] = useState(false);
  const [workSessionRequests, setWorkSessionRequests] = useState(loadWorkSessionRequests);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      setIsAuthLoading(true);
      setAuthError('');
      try {
        const session = await getCurrentSession();
        if (!active) return;
        if (!session) {
          setIsAuthenticated(false);
          const params = new URLSearchParams(window.location.search);
          if (params.has('auth_error')) {
            setAuthError('Sign-in could not be completed. Check your account and try again.');
          }
          return;
        }

        const supportedRoles = Object.keys(ROLE_DEFINITIONS);
        if (!supportedRoles.includes(session.role)) {
          throw new Error('Your account does not have a supported audit application role.');
        }

        const profile = session.user;
        const username = profile.username || profile.subject;
        setUser((previous) => ({
          ...previous,
          username,
          email: profile.email || '',
          fullName: profile.fullName || username || '',
          jobTitle: profile.jobTitle || '',
          department: profile.department || '',
          sessionId: profile.subject || ''
        }));
        setCurrentRoleKey(session.role);
        setIsAuthenticated(true);
      } catch (error) {
        if (!active) return;
        console.error('Unable to restore the Keycloak session:', error);
        setIsAuthenticated(false);
        setAuthError(error.message === 'Your account does not have a supported audit application role.'
          ? error.message
          : 'Unable to reach the authentication service. Check that the backend is running and try again.');
      } finally {
        if (active) setIsAuthLoading(false);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, [authRetryCount]);

  useEffect(() => {
    const syncRequests = (event) => {
      if (event.key !== WORK_SESSION_REQUESTS_KEY) return;
      setWorkSessionRequests(loadWorkSessionRequests());
    };
    window.addEventListener('storage', syncRequests);
    return () => window.removeEventListener('storage', syncRequests);
  }, []);

  useEffect(() => {
    const expiryKey = getWorkSessionExpiryKey(user.username);
    const syncExpiry = (event) => {
      if (event.key !== expiryKey || !event.newValue) return;
      const expiry = Number(event.newValue);
      if (!Number.isFinite(expiry) || expiry <= 0) return;
      setWorkSessionExpiresAt(expiry);
      setWorkSessionTtl(Math.max(0, Math.ceil((expiry - Date.now()) / 1000)));
    };
    window.addEventListener('storage', syncExpiry);
    return () => window.removeEventListener('storage', syncExpiry);
  }, [user.username]);

  useEffect(() => {
    const expiry = readOrCreateWorkSessionExpiry(user.username);
    setWorkSessionExpiresAt(expiry);
    setWorkSessionTtl(Math.max(0, Math.ceil((expiry - Date.now()) / 1000)));
  }, [user.username]);

  // Administrator-managed identity directory. In production, synchronize these
  // records with Keycloak users and realm/group assignments.
  const [registeredUsers, setRegisteredUsers] = useState(() => {
    const stored = localStorage.getItem('aegis_managed_users');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      } catch (error) {
        console.error('Unable to restore managed users:', error);
      }
    }
    return [
      {
        id: 'usr-sara',
        username: 'sara.elamrani',
        email: 'sara.elamrani@aoditers.iccn',
        fullName: 'Sara El Amrani',
        role: 'admin_pam',
        department: 'Governance and Assurance',
        jobTitle: 'Governance Director',
        active: true
      },
      {
        id: 'usr-youssef',
        username: 'youssef.mrbt',
        email: 'youssef.marabit@aoditers.iccn',
        fullName: 'Youssef El Amrani',
        role: 'auditor_lead',
        department: 'Cybersecurity and Digital Infrastructure',
        jobTitle: 'Audit Lead',
        active: true
      },
      {
        id: 'usr-hamza',
        username: 'hamza.alami',
        email: 'hamza.alami@aoditers.iccn',
        fullName: 'Hamza Alami',
        role: 'auditor_staff',
        department: 'Financial Compliance',
        jobTitle: 'Financial Auditor',
        active: true
      }
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('aegis_managed_users', JSON.stringify(registeredUsers));
    } catch (error) {
      console.error('Unable to persist managed users:', error);
    }
  }, [registeredUsers]);

  const createManagedUser = (userData) => {
    if (currentRoleKey !== 'admin_pam') return null;
    const email = String(userData.email || '').trim();
    const username = String(userData.username || email.split('@')[0]).trim();
    if (!email || !username || !String(userData.fullName || '').trim()) return null;
    if (registeredUsers.some((item) => item.email.toLowerCase() === email.toLowerCase()
      || item.username.toLowerCase() === username.toLowerCase())) return null;

    const created = {
      id: globalThis.crypto?.randomUUID?.() || `usr-${Date.now()}`,
      username,
      email,
      fullName: String(userData.fullName).trim(),
      role: userData.role || 'auditor_staff',
      department: String(userData.department || 'Audit Practice').trim(),
      jobTitle: String(userData.jobTitle || 'Auditor').trim(),
      active: userData.active !== false
    };
    setRegisteredUsers((previous) => [created, ...previous]);
    return created;
  };

  const updateManagedUser = (userId, changes) => {
    if (currentRoleKey !== 'admin_pam') return false;
    setRegisteredUsers((previous) => previous.map((item) => (
      item.id === userId ? { ...item, ...changes } : item
    )));
    return true;
  };

  const removeManagedUser = (userId) => {
    if (currentRoleKey !== 'admin_pam') return false;
    setRegisteredUsers((previous) => previous.filter((item) => item.id !== userId));
    return true;
  };

  // Recycle Bin & 3-Hour Deletion Cooldown
  const [recycleBin, setRecycleBin] = useState(() => {
    const stored = localStorage.getItem('aegis_recycle_bin');
    if (!stored) return initialRecycleBin;
    try {
      return JSON.parse(stored).map((item) => ({
        ...item,
        reason: item.reason || 'Reason not recorded.',
        seen: item.seen === true
      }));
    } catch (error) {
      console.error('Unable to restore Recycle Bin:', error);
      return initialRecycleBin;
    }
  });
  const [lastDeletionTimestamp, setLastDeletionTimestamp] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem('aegis_recycle_bin', JSON.stringify(recycleBin));
    } catch (error) {
      console.error('Unable to save Recycle Bin:', error);
    }
  }, [recycleBin]);

  // Work Hours Countdown Timer
  useEffect(() => {
    if (!isAuthenticated) return;

    const updateRemainingTime = () => {
      const remainingSeconds = Math.max(0, Math.ceil((workSessionExpiresAt - Date.now()) / 1000));
      setWorkSessionTtl(remainingSeconds);
      setIsSessionWarning(remainingSeconds > 0 && remainingSeconds <= 1800);
    };

    updateRemainingTime();
    const interval = setInterval(updateRemainingTime, 1000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') updateRemainingTime();
    };
    window.addEventListener('focus', updateRemainingTime);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', updateRemainingTime);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, workSessionExpiresAt]);

  const resetWorkSession = (userId = user.username) => {
    const expiresAt = Date.now() + WORK_SESSION_DURATION_MS;
    try {
      localStorage.setItem(getWorkSessionExpiryKey(userId), String(expiresAt));
    } catch (error) {
      console.error('Unable to persist work-session deadline:', error);
      return false;
    }
    setWorkSessionExpiresAt(expiresAt);
    setWorkSessionTtl(Math.ceil(WORK_SESSION_DURATION_MS / 1000));
    setIsSessionWarning(false);
    return true;
  };

  const startOrResumeWorkSession = (userId) => {
    const expiresAt = readOrCreateWorkSessionExpiry(userId);
    if (expiresAt <= Date.now()) {
      return resetWorkSession(userId);
    }
    setWorkSessionExpiresAt(expiresAt);
    setWorkSessionTtl(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    setIsSessionWarning(false);
    return true;
  };

  const requestWorkSessionExtension = (hours) => {
    const requestedHours = Number(hours);
    if (!isAuthenticated || !Number.isInteger(requestedHours) || requestedHours < 1 || requestedHours > 8) {
      return false;
    }
    const request = {
      id: globalThis.crypto?.randomUUID?.() || `time-request-${Date.now()}`,
      requesterId: user.username,
      requesterName: user.fullName,
      requestedHours,
      requestedAt: new Date().toISOString(),
      status: 'pending'
    };
    const nextRequests = [request, ...workSessionRequests];
    try {
      localStorage.setItem(WORK_SESSION_REQUESTS_KEY, JSON.stringify(nextRequests));
    } catch (error) {
      console.error('Unable to save work-session extension request:', error);
      return false;
    }
    setWorkSessionRequests(nextRequests);
    return true;
  };

  const extendWorkSession = (hours, userId = user.username) => {
    const addedHours = Number(hours);
    if (!isAuthenticated || currentRoleKey !== 'admin_pam'
      || !Number.isInteger(addedHours) || addedHours < 1 || addedHours > 8) {
      return false;
    }
    const expiresAt = Math.max(Date.now(), readOrCreateWorkSessionExpiry(userId))
      + addedHours * 60 * 60 * 1000;
    try {
      localStorage.setItem(getWorkSessionExpiryKey(userId), String(expiresAt));
    } catch (error) {
      console.error('Unable to persist work-session deadline:', error);
      return false;
    }
    if (userId === user.username) {
      setWorkSessionExpiresAt(expiresAt);
      setWorkSessionTtl(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
      setIsSessionWarning(false);
    }
    return true;
  };

  const approveWorkSessionExtension = (requestId) => {
    if (currentRoleKey !== 'admin_pam') return false;
    const request = workSessionRequests.find((item) => item.id === requestId && item.status === 'pending');
    if (!request) return false;
    const expiresAt = Math.max(Date.now(), readOrCreateWorkSessionExpiry(request.requesterId))
      + request.requestedHours * 60 * 60 * 1000;
    const nextRequests = workSessionRequests.map((item) => item.id === requestId
      ? {
          ...item,
          status: 'approved',
          reviewedAt: new Date().toISOString(),
          reviewedBy: user.fullName
        }
      : item);
    try {
      localStorage.setItem(WORK_SESSION_REQUESTS_KEY, JSON.stringify(nextRequests));
      localStorage.setItem(getWorkSessionExpiryKey(request.requesterId), String(expiresAt));
    } catch (error) {
      console.error('Unable to persist work-session approval:', error);
      try {
        localStorage.setItem(WORK_SESSION_REQUESTS_KEY, JSON.stringify(workSessionRequests));
      } catch (rollbackError) {
        console.error('Unable to restore the pending work-session request:', rollbackError);
      }
      return false;
    }
    setWorkSessionRequests(nextRequests);
    if (request.requesterId === user.username) {
      setWorkSessionExpiresAt(expiresAt);
      setWorkSessionTtl(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
      setIsSessionWarning(false);
    }
    return true;
  };

  const rejectWorkSessionExtension = (requestId) => {
    if (currentRoleKey !== 'admin_pam') return false;
    if (!workSessionRequests.some((item) => item.id === requestId && item.status === 'pending')) {
      return false;
    }
    const nextRequests = workSessionRequests.map((item) => (
      item.id === requestId && item.status === 'pending'
        ? {
            ...item,
            status: 'rejected',
            reviewedAt: new Date().toISOString(),
            reviewedBy: user.fullName
          }
        : item
    ));
    try {
      localStorage.setItem(WORK_SESSION_REQUESTS_KEY, JSON.stringify(nextRequests));
    } catch (error) {
      console.error('Unable to save work-session rejection:', error);
      return false;
    }
    setWorkSessionRequests(nextRequests);
    return true;
  };

  const currentRole = ROLE_DEFINITIONS[currentRoleKey] || ROLE_DEFINITIONS.auditor_staff;

  // Format work hours countdown into HH:MM:SS
  const formatWorkHours = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const startLogin = () => {
    window.location.assign('/api/v1/auth/login');
  };

  const retrySession = () => {
    setAuthRetryCount((count) => count + 1);
  };

  // Editable Profile updater
  const updateUserProfile = (editableData) => {
    const mediaKeys = ['githubUrl', 'linkedinUrl', 'instagramUrl', 'portfolioUrl'];
    const normalizedMedia = {};
    mediaKeys.forEach((key) => {
      if (typeof editableData[key] !== 'string') return;
      const value = editableData[key].trim();
      normalizedMedia[key] = value
        ? (/^https?:\/\//i.test(value) ? value : `https://${value}`)
        : '';
    });
    const updatedUser = { ...user, ...editableData, ...normalizedMedia };
    try {
      localStorage.setItem('aegis_user_profile', JSON.stringify(updatedUser));
    } catch (error) {
      console.error('Unable to save profile:', error);
      throw error;
    }
    setUser(updatedUser);
  };

  // Recycle Bin & 3-Hour Deletion Cooldown Logic
  const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

  const canDeleteItem = () => {
    if (lastDeletionTimestamp === 0) return { allowed: true, waitSeconds: 0 };
    const elapsed = Date.now() - lastDeletionTimestamp;
    if (elapsed < THREE_HOURS_MS) {
      const remainingSeconds = Math.ceil((THREE_HOURS_MS - elapsed) / 1000);
      return { allowed: false, remainingSeconds };
    }
    return { allowed: true, remainingSeconds: 0 };
  };

  const deleteItemToRecycleBin = (item, type, reason = '', assignedMission = null) => {
    const check = canDeleteItem();
    if (!check.allowed) {
      const mins = Math.ceil(check.remainingSeconds / 60);
      alert(`Deletion Lockout Active: To prevent accidental batch loss, another item cannot be deleted for ${mins} minutes.`);
      return false;
    }

    const recItem = {
      id: `REC-${Date.now().toString().slice(-4)}`,
      title: item.title || item.name || item.id,
      type: type || 'Audit Item',
      originalId: item.id,
      deletedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      deletedTimestamp: Date.now(),
      reason: reason.trim() || 'No reason provided.',
      removedBy: user.fullName,
      assignedMission,
      seen: false,
      data: item
    };

    setRecycleBin((prev) => [recItem, ...prev]);
    setLastDeletionTimestamp(Date.now());
    return true;
  };

  const restoreItemFromRecycleBin = (id) => {
    const item = recycleBin.find((r) => r.id === id);
    if (!item) return null;
    setRecycleBin((prev) => prev.filter((r) => r.id !== id));
    return item;
  };

  const markRecycleBinItemSeen = (id) => {
    setRecycleBin((previous) => previous.map((item) => (
      item.id === id ? { ...item, seen: true } : item
    )));
  };

  const logout = async () => {
    try {
      const csrf = await getCsrfToken();
      // Use browser navigation so the Keycloak logout redirect completes without fetch/CORS.
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = '/api/v1/auth/logout';
      const tokenInput = document.createElement('input');
      tokenInput.type = 'hidden';
      tokenInput.name = '_csrf';
      tokenInput.value = csrf.token;
      form.appendChild(tokenInput);
      document.body.appendChild(form);
      form.submit();
    } catch (error) {
      console.error('Unable to sign out of the Keycloak session:', error);
      window.alert('Sign-out could not be completed. Please try again.');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isAuthLoading,
        authError,
        user,
        currentRole,
        currentRoleKey,
        authProvider,
        workSessionTtl,
        formattedWorkHours: formatWorkHours(workSessionTtl),
        isSessionWarning,
        workSessionRequests,
        requestWorkSessionExtension,
        extendWorkSession,
        approveWorkSessionExtension,
        rejectWorkSessionExtension,
        startLogin,
        retrySession,
        updateUserProfile,
        logout,
        // Recycle Bin & Deletion Lockout
        recycleBin,
        unreadRecycleBinCount: recycleBin.filter((item) => !item.seen).length,
        deleteItemToRecycleBin,
        restoreItemFromRecycleBin,
        markRecycleBinItemSeen,
        canDeleteItem,
        // RBAC Helpers
        canSignOff: currentRole.canSignOff,
        canUpload: currentRole.canUpload,
        canAccessPam: currentRole.canAccessPam,
        canManageUsers: currentRole.canManageUsers,
        isReadOnly: currentRole.readOnly,
        isGuest: currentRole.isGuest,
        registeredUsers,
        createManagedUser,
        updateManagedUser,
        removeManagedUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
