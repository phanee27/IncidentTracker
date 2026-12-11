// These lists mirror the enums in server/models/Incident.js
export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const CATEGORIES = ['Hardware', 'Software', 'Network', 'Access', 'Email', 'Other'];

// Workflow: Open -> In Progress -> Resolved -> Closed
export const NEXT_STATUS = {
  Open: 'In Progress',
  'In Progress': 'Resolved',
  Resolved: 'Closed',
  Closed: null,
};

// Fields each role may change (the backend enforces the same rules).
export const EDITABLE_FIELDS = {
  admin: ['title', 'description', 'category', 'priority', 'status', 'assignedTo', 'resolutionNotes'],
  agent: ['status', 'priority', 'resolutionNotes'],
  reporter: ['title', 'description', 'category'],
};

export const ROLE_LABELS = {
  admin: 'Admin',
  agent: 'Support Agent',
  reporter: 'Reporter',
};

export const STATUS_STYLES = {
  Open: { badge: 'bg-blue-50 text-blue-700 ring-blue-600/20', bar: 'bg-blue-500' },
  'In Progress': { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20', bar: 'bg-amber-500' },
  Resolved: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', bar: 'bg-emerald-500' },
  Closed: { badge: 'bg-slate-100 text-slate-600 ring-slate-500/20', bar: 'bg-slate-400' },
};

export const PRIORITY_STYLES = {
  Low: { text: 'text-slate-600', dot: 'bg-slate-400', bar: 'bg-slate-400' },
  Medium: { text: 'text-sky-700', dot: 'bg-sky-500', bar: 'bg-sky-500' },
  High: { text: 'text-orange-700', dot: 'bg-orange-500', bar: 'bg-orange-500' },
  Critical: { text: 'text-red-700', dot: 'bg-red-600', bar: 'bg-red-600' },
};

export const ROLE_STYLES = {
  admin: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  agent: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  reporter: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};
