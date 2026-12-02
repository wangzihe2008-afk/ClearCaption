// Role is a workspace preference, not a session owner or an account permission.
// Changing it must never clear transcripts, saved sessions, or other preferences.
export class WorkspaceRole {
  constructor(storage) { this.storage = storage; }
  get value() {
    const role = this.storage.getItem('cc-workspace-role');
    return ['speaker', 'listener'].includes(role) ? role : null;
  }
  select(role) {
    if (!['speaker', 'listener'].includes(role)) throw new Error('INVALID_INPUT');
    this.storage.setItem('cc-workspace-role', role);
  }
  clear() { this.storage.removeItem('cc-workspace-role'); }
}
