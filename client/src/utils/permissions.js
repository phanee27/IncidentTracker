// UI-only permission checks used to show or hide buttons.
// The backend enforces the same rules; these only keep the UI tidy.

const isOwner = (user, incident) => incident.createdBy?._id === user._id;

export const canEditIncident = (user, incident) => {
  if (!user || !incident) return false;
  if (user.role === 'admin' || user.role === 'agent') return true;
  return isOwner(user, incident) && incident.status === 'Open';
};

export const canDeleteIncident = (user, incident) => {
  if (!user || !incident) return false;
  if (user.role === 'admin') return true;
  return user.role === 'reporter' && isOwner(user, incident) && incident.status === 'Open';
};
