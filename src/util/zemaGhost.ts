export interface ZemaGhostConfig {
  hideOnline: boolean;
  hideRead: boolean;
  hideTyping: boolean;
  hideStoryView: boolean;
  saveDeleted: boolean;
}

export const zemaGhost: ZemaGhostConfig = {
  hideOnline: false,
  hideRead: false,
  hideTyping: false,
  hideStoryView: false,
  saveDeleted: false,
};

try {
  const ch = new BroadcastChannel('zema_ghost');
  ch.onmessage = (ev) => {
    const d = ev.data;
    if (d && typeof d === 'object' && d.type === 'SYNC_CONFIG') {
      zemaGhost.hideOnline = Boolean(d.hideOnline);
      zemaGhost.hideRead = Boolean(d.hideRead);
      zemaGhost.hideTyping = Boolean(d.hideTyping);
      zemaGhost.hideStoryView = Boolean(d.hideStoryView);
      zemaGhost.saveDeleted = Boolean(d.saveDeleted);
    }
  };
  ch.postMessage({ type: 'REQUEST_SYNC' });
} catch (_) {
  // Ignore if BroadcastChannel unavailable
}

export function isZemaGhostEnabled(key: keyof ZemaGhostConfig): boolean {
  return Boolean(zemaGhost[key]);
}
