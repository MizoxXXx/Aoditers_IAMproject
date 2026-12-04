import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  Pencil,
  Trash2,
  X,
  Check,
  KeyRound
} from 'lucide-react';

const ROLE_OPTIONS = [
  ['admin_pam', 'PAM Administrator'],
  ['auditor_lead', 'Lead Auditor'],
  ['auditor_staff', 'Staff Auditor'],
  ['third_party_auditor', 'External Assessor'],
  ['guest_observer', 'Guest Observer']
];

const EMPTY_USER = {
  fullName: '',
  username: '',
  email: '',
  role: 'auditor_staff',
  department: '',
  jobTitle: '',
  active: true
};

export const AdminDashboard = () => {
  const {
    currentRoleKey,
    registeredUsers,
    createManagedUser,
    updateManagedUser,
    removeManagedUser
  } = useAuth();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_USER);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  if (currentRoleKey !== 'admin_pam') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
        Administrator access is required.
      </div>
    );
  }

  const filteredUsers = registeredUsers.filter((item) => (
    `${item.fullName} ${item.username} ${item.email} ${item.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  ));

  const handleSubmit = (event) => {
    event.preventDefault();
    const success = editingId
      ? updateManagedUser(editingId, form)
      : createManagedUser(form);
    if (!success) {
      setFeedback('User could not be saved. Check the email and username for duplicates.');
      return;
    }
    setFeedback(editingId ? 'User updated.' : 'User provisioned.');
    setEditingId(null);
    setForm(EMPTY_USER);
    setTimeout(() => setFeedback(''), 2200);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      fullName: item.fullName,
      username: item.username,
      email: item.email,
      role: item.role,
      department: item.department || '',
      jobTitle: item.jobTitle || '',
      active: item.active !== false
    });
  };

  const deactivate = (item) => {
    updateManagedUser(item.id, { active: item.active === false });
  };

  const removeUser = (item) => {
    removeManagedUser(item.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#212F52] dark:text-[#BBE7FC]" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Administration dashboard</h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Manage identities, audit roles, and account state.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search users"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-[#61AFEF]/30 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
          />
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300">
          <Check className="h-4 w-4" />
          {feedback}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#21252B]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              {editingId ? <Pencil className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {editingId ? 'Edit managed user' : 'Provision user'}
            </h2>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_USER); }} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="space-y-3">
            {[
              ['fullName', 'Full name', 'text'],
              ['username', 'Username', 'text'],
              ['email', 'Email', 'email'],
              ['department', 'Department', 'text'],
              ['jobTitle', 'Job title', 'text']
            ].map(([field, label, type]) => (
              <label key={field} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {label}
                <input
                  type={type}
                  required={field === 'fullName' || field === 'email'}
                  value={form[field]}
                  onChange={(event) => setForm((previous) => ({ ...previous, [field]: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-[#61AFEF]/30 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
                />
              </label>
            ))}
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Audit role
              <select
                value={form.role}
                onChange={(event) => setForm((previous) => ({ ...previous, role: event.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-white"
              >
                {ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-[#2E3F6E] dark:text-slate-200">
              Account active
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((previous) => ({ ...previous, active: event.target.checked }))}
                className="h-4 w-4 accent-[#212F52]"
              />
            </label>
            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#212F52] px-4 py-2.5 text-xs font-bold text-white dark:bg-[#BBE7FC] dark:text-[#212F52]">
              {editingId ? <Pencil className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
              {editingId ? 'Save changes' : 'Create managed account'}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-enterprise dark:border-[#2E3F6E] dark:bg-[#21252B]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-[#2E3F6E]/60">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Users className="h-4 w-4" />
              Managed users
            </h2>
            <span className="text-[11px] text-slate-500">{filteredUsers.length} account(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500 dark:border-[#2E3F6E] dark:bg-[#161F36] dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3F6E]/60">
                {filteredUsers.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-[#161F36]/60">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{item.fullName}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500">{item.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {ROLE_OPTIONS.find(([value]) => value === item.role)?.[1] || item.role}
                    </td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => deactivate(item)} className={`rounded-full px-2 py-1 text-[10px] font-bold ${item.active !== false ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                        {item.active !== false ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => startEdit(item)} className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-[#212F52] dark:hover:bg-[#161F36] dark:hover:text-[#BBE7FC]" title="Edit user">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => removeUser(item)} className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-300" title="Remove user">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
