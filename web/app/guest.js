export class GuestAccess {
  constructor(storage) {
    this.storage = storage;
    this.token = storage.getItem('cc-guest-token') || '';
    this.expires = Number(storage.getItem('cc-guest-expires')) || 0;
    this.pending = null;
  }

  async ensure(api) {
    if (this.pending) return this.pending;
    // A token can outlive the local database when the app is unpacked into
    // a new folder, even though its browser expiry has not passed.
    if (!this.token || this.expires <= Date.now()) this.clear();
    this.pending = (async () => {
      const session = await api('/api/guest', { method: 'POST', body: {} });
      this.token = session.token;
      this.expires = session.expires;
      this.storage.setItem('cc-guest-token', this.token);
      this.storage.setItem('cc-guest-expires', String(this.expires));
    })();
    try { await this.pending; }
    finally { this.pending = null; }
  }

  clear() {
    this.token = '';
    this.expires = 0;
    this.storage.removeItem('cc-guest-token');
    this.storage.removeItem('cc-guest-expires');
  }
}
