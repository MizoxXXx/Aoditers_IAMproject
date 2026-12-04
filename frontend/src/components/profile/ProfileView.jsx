import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  UserCheck, 
  BriefcaseBusiness,
  Building2,
  Phone,
  Globe2,
  BadgeCheck,
  Edit2,
  Save,
  X,
  Check,
  Github,
  ImagePlus,
  Trophy,
  ShieldCheck,
  ClipboardCheck,
  FileCheck2,
  Target,
  Linkedin,
  Instagram,
  ExternalLink,
} from 'lucide-react';

export const ProfileView = ({ missions = [] }) => {
  const { 
    user, 
    currentRole, 
    updateUserProfile
  } = useAuth();
  const { t } = useLanguage();

  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [imageError, setImageError] = useState('');

  // Editable Profile Form State
  const [formData, setFormData] = useState({
    fullName: user.fullName || '',
    jobTitle: user.jobTitle || '',
    department: user.department || '',
    phone: user.phone || '',
    bio: user.bio || '',
    timezone: user.timezone || '',
    githubUrl: user.githubUrl || '',
    linkedinUrl: user.linkedinUrl || '',
    instagramUrl: user.instagramUrl || '',
    portfolioUrl: user.portfolioUrl || '',
    avatarImage: user.avatarImage || '',
    coverImage: user.coverImage || ''
  });

  useEffect(() => {
    setFormData((previous) => ({
      ...previous,
      fullName: user.fullName || '',
      jobTitle: user.jobTitle || '',
      department: user.department || '',
      phone: user.phone || '',
      bio: user.bio || '',
      timezone: user.timezone || '',
      githubUrl: user.githubUrl || '',
      linkedinUrl: user.linkedinUrl || '',
      instagramUrl: user.instagramUrl || '',
      portfolioUrl: user.portfolioUrl || '',
      avatarImage: user.avatarImage || '',
      coverImage: user.coverImage || ''
    }));
  }, [user]);

  const resetForm = () => {
    setImageError('');
    setSaveError('');
    setFormData({
      fullName: user.fullName || '',
      jobTitle: user.jobTitle || '',
      department: user.department || '',
      phone: user.phone || '',
      bio: user.bio || '',
      timezone: user.timezone || '',
      githubUrl: user.githubUrl || '',
      linkedinUrl: user.linkedinUrl || '',
      instagramUrl: user.instagramUrl || '',
      portfolioUrl: user.portfolioUrl || '',
      avatarImage: user.avatarImage || '',
      coverImage: user.coverImage || ''
    });
  };

  const handleStartEdit = () => {
    resetForm();
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    resetForm();
    setIsEditing(false);
  };

  const handleRemoveImage = (field) => {
    setFormData((previous) => ({ ...previous, [field]: '' }));
  };

  const handleDirectImageChange = (field, event) => {
    setIsEditing(true);
    handleImageChange(field, event);
  };

  useEffect(() => {
    if (!isEditing) return;
    const saveTimeout = window.setTimeout(() => {
      try {
        updateUserProfile(formData);
      } catch {
        setSaveError('Changes could not be saved.');
      }
    }, 400);
    return () => window.clearTimeout(saveTimeout);
  }, [formData.avatarImage, formData.coverImage, isEditing]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setSaveError('');
    try {
      updateUserProfile(formData);
    } catch {
      setSaveError('Your profile could not be saved. Check available browser storage and try again.');
      return;
    }
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleImageChange = (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setImageError('Choose a JPG, PNG, WEBP, or GIF image.');
      event.target.value = '';
      return;
    }
    if (file.size > 750 * 1024) {
      setImageError('Choose an image smaller than 750 KB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((previous) => ({ ...previous, [field]: String(reader.result) }));
      setImageError('');
    };
    reader.onerror = () => setImageError('The selected image could not be read.');
    reader.readAsDataURL(file);
  };

  const totalControls = missions.reduce((total, mission) => total + (mission.controls?.length || 0), 0);
  const totalEvidence = missions.reduce(
    (total, mission) => total + Math.max(mission.evidence?.length || 0, mission.evidenceCount || 0),
    0
  );
  const completedMissions = missions.filter((mission) => mission.status === 'status_completed').length;
  const frameworkCount = new Set(missions.map((mission) => mission.framework).filter(Boolean)).size;
  const safeGithubUrl = typeof user.githubUrl === 'string'
    && /^https:\/\/(www\.)?github\.com\/[^\s]*$/i.test(user.githubUrl)
    ? user.githubUrl
    : '';
  const normalizeLink = (value) => {
    if (typeof value !== 'string' || !value.trim()) return '';
    const withProtocol = /^https?:\/\//i.test(value.trim())
      ? value.trim()
      : `https://${value.trim()}`;
    return /^https?:\/\/[^\s]+$/i.test(withProtocol) ? withProtocol : '';
  };
  const socialLinks = [
    { key: 'githubUrl', label: 'GitHub', url: normalizeLink(user.githubUrl), Icon: Github },
    { key: 'linkedinUrl', label: 'LinkedIn', url: normalizeLink(user.linkedinUrl), Icon: Linkedin },
    { key: 'instagramUrl', label: 'Instagram', url: normalizeLink(user.instagramUrl), Icon: Instagram },
    { key: 'portfolioUrl', label: 'Portfolio', url: normalizeLink(user.portfolioUrl), Icon: ExternalLink }
  ].filter((link) => link.url);
  const achievements = [
    { title: 'First mission', description: 'An audit mission is in the workspace.', earned: missions.length > 0, Icon: Target },
    { title: 'Control mapper', description: '10 or more controls are documented.', earned: totalControls >= 10, Icon: ClipboardCheck },
    { title: 'Evidence curator', description: '10 or more evidence records are attached.', earned: totalEvidence >= 10, Icon: FileCheck2 },
    { title: 'Standards explorer', description: 'Audit work spans at least 3 frameworks.', earned: frameworkCount >= 3, Icon: ShieldCheck },
    { title: 'Mission closer', description: 'A mission has been completed.', earned: completedMissions > 0, Icon: Trophy }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center space-x-2.5">
            <UserCheck className="w-5 h-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <span>{t('profile_title')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('profile_subtitle')}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          {isEditing && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-white dark:bg-[#161F36] text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#2A3C68]"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('cancel_edit')}</span>
            </button>
          )}

        </div>
      </div>

      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center space-x-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-500" />
          <span>{t('profile_updated')}</span>
        </div>
      )}
      {saveError && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs font-semibold text-red-700 dark:text-red-400">
          {saveError}
        </div>
      )}

      {/* Main Profile Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Identity & Security Clearance Card */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-6 rounded-xl bg-white dark:bg-[#212F52] border border-slate-200 dark:border-[#2E3F6E] shadow-enterprise flex flex-col items-center text-center">
            <label
              htmlFor="profile-cover-upload"
              className="relative -mx-6 -mt-6 mb-[-2.5rem] h-32 w-[calc(100%+3rem)] cursor-pointer rounded-t-xl bg-gradient-to-br from-[#212F52] via-[#3B5B91] to-[#61AFEF] bg-cover bg-center"
              style={user.coverImage ? { backgroundImage: `url("${user.coverImage}")` } : undefined}
              aria-label="Profile cover image"
            >
              <span className="absolute bottom-3 right-4 rounded-full bg-slate-950/45 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
                Change cover
              </span>
              <input
                id="profile-cover-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => handleDirectImageChange('coverImage', event)}
              />
            </label>
            {/* Avatar / Monogram */}
            <label
              htmlFor="profile-avatar-upload"
              className="relative z-10 mb-4 flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#212F52] text-2xl font-bold text-[#BBE7FC] shadow-subtle dark:border-[#212F52] dark:bg-[#BBE7FC] dark:text-[#212F52]"
              title="Click to change profile photo"
            >
              {user.avatarImage ? (
                <img src={user.avatarImage} alt={`${user.fullName} profile`} className="h-full w-full object-cover" />
              ) : (
                user.fullName ? user.fullName.charAt(0) : 'A'
              )}
              <input
                id="profile-avatar-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => handleDirectImageChange('avatarImage', event)}
              />
            </label>

            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {user.fullName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {user.email}
            </p>

            <div className="mt-4 flex flex-col items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${currentRole.badgeClass}`}>
                {currentRole.name}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {user.department || 'Audit team'}
              </span>
            </div>

            {user.certifications?.length > 0 && (
              <div className="mt-5 w-full border-t border-slate-100 pt-4 text-left dark:border-[#3E4451]">
                <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <BadgeCheck className="h-4 w-4" />
                  Certifications
                </h3>
                <ul className="space-y-2">
                  {user.certifications.map((certification) => (
                    <li key={certification} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-[#282C34] dark:text-slate-200">
                      {certification}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

        </div>

        {/* Editable profile details */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-enterprise dark:border-[#3E4451] dark:bg-[#21252B]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3F6E]/50">
              <div>
                <UserCheck className="w-4 h-4 text-[#212F52] dark:text-[#BBE7FC]" />
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">Profile information</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Contact and professional details for your audit work.</p>
              </div>
              {isEditing ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#BBE7FC]/30 text-[#212F52] dark:text-[#BBE7FC]">
                  Editing
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="text-[11px] font-semibold text-[#212F52] dark:text-[#BBE7FC] hover:underline"
                >
                  Edit profile
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                      {t('job_title')}
                    </label>
                    <input
                      type="text"
                      value={formData.jobTitle}
                      onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                      {t('department')}
                    </label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                      {t('phone')}
                    </label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="github-profile-url" className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    GitHub profile
                  </label>
                  <input
                    id="github-profile-url"
                    type="url"
                    value={formData.githubUrl}
                    onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                    placeholder="https://github.com/your-username"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    ['linkedinUrl', 'LinkedIn', 'https://linkedin.com/in/username'],
                    ['instagramUrl', 'Instagram', 'https://instagram.com/username'],
                    ['portfolioUrl', 'Portfolio or website', 'https://example.com']
                  ].map(([field, label, placeholder]) => (
                    <label key={field} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {label}
                      <input
                        type="url"
                        value={formData[field]}
                        onChange={(event) => setFormData((previous) => ({ ...previous, [field]: event.target.value }))}
                        placeholder={placeholder}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#212F52] dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
                      />
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    About
                  </label>
                  <textarea
                    rows={3}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2E3F6E] bg-slate-50 dark:bg-[#161F36] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#212F52]"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-[#3E4451] dark:bg-[#282C34]">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <ImagePlus className="h-4 w-4" />
                    Personalize your profile
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { field: 'avatarImage', label: 'Profile photo', image: formData.avatarImage },
                      { field: 'coverImage', label: 'Background cover', image: formData.coverImage }
                    ].map(({ field, label, image }) => (
                      <label key={field} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-[#3E4451] dark:bg-[#21252B] dark:text-slate-200">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-200 text-slate-500 dark:bg-[#161F36]">
                          {image ? (
                            <img src={image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ImagePlus className="h-5 w-5" />
                          )}
                        </span>
                        <span>
                          {label}
                          <span className="mt-1 block text-[10px] font-normal text-slate-500">Choose an image (up to 750 KB)</span>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(event) => handleImageChange(field, event)}
                        />
                        {image && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              handleRemoveImage(field);
                            }}
                            className="ml-auto rounded px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                          >
                            Remove
                          </button>
                        )}
                      </label>
                    ))}
                  </div>
                  {imageError && <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{imageError}</p>}
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2E3F6E] text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    {t('cancel_edit')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#212F52] dark:bg-[#BBE7FC] text-white dark:text-[#212F52] font-semibold flex items-center space-x-1.5 hover:opacity-90"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('save_profile')}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { label: 'Position', value: user.jobTitle, Icon: BriefcaseBusiness },
                    { label: 'Department', value: user.department, Icon: Building2 },
                    { label: 'Contact number', value: user.phone, Icon: Phone },
                    { label: 'Time zone', value: user.timezone, Icon: Globe2 }
                  ].map(({ label, value, Icon }) => (
                    <div key={label} className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 dark:border-[#3E4451] dark:bg-[#282C34]">
                      <dt className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <Icon className="h-4 w-4" />
                        {label}
                      </dt>
                      <dd className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-100">{value || 'Not provided'}</dd>
                    </div>
                  ))}
                </dl>
                {socialLinks.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {socialLinks.map(({ key, label, url, Icon }) => (
                      <a
                        key={key}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-[#3E4451] dark:bg-[#282C34] dark:text-slate-200 dark:hover:text-blue-300"
                        title={`Open ${label}`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </a>
                    ))}
                  </div>
                )}
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/80 p-4 dark:border-[#3E4451] dark:bg-[#282C34]">
                  <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">About</h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{user.bio || 'Add a short professional introduction to your profile.'}</p>
                </div>
              </div>
            )}
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-enterprise dark:border-[#3E4451] dark:bg-[#21252B]">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-[#3E4451] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Audit achievements
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Earned from activity in this audit workspace.</p>
              </div>
              <div className="flex gap-2 text-center">
                {[
                  ['Missions', missions.length],
                  ['Controls', totalControls],
                  ['Evidence', totalEvidence]
                ].map(([label, value]) => (
                  <div key={label} className="min-w-16 rounded-lg bg-slate-50 px-3 py-2 dark:bg-[#282C34]">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{value}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {achievements.map(({ title, description, earned, Icon }) => (
                <div
                  key={title}
                  className={`flex items-center gap-3 rounded-lg border p-3 ${
                    earned
                      ? 'border-amber-300/70 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/20'
                      : 'border-slate-200 bg-slate-50/70 opacity-65 dark:border-[#3E4451] dark:bg-[#282C34]'
                  }`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    earned ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-slate-200 text-slate-500 dark:bg-[#161F36] dark:text-slate-400'
                  }`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{description}</span>
                    <span className={`mt-1 block text-[9px] font-bold uppercase tracking-wide ${earned ? 'text-amber-700 dark:text-amber-300' : 'text-slate-400'}`}>
                      {earned ? 'Earned' : 'In progress'}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};
