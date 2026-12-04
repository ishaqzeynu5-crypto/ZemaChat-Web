export interface ZemaGhostState {
  hideRead: boolean;
  hideTyping: boolean;
  hideStories: boolean;
}

const state: ZemaGhostState = {
  hideRead: false,
  hideTyping: false,
  hideStories: false,
};

try {
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel('zema_ghost');
    ch.onmessage = (ev) => {
      const d = ev.data;
      if (d && d.type === 'SET_STATE') {
        state.hideRead = Boolean(d.hideRead);
        state.hideTyping = Boolean(d.hideTyping);
        state.hideStories = Boolean(d.hideStories);
      }
    };
    ch.postMessage({ type: 'REQUEST_STATE' });
  }
} catch {
  // ignore in restricted contexts
}

export function isZemaHideRead(): boolean {
  return state.hideRead;
}

export function isZemaHideTyping(): boolean {
  return state.hideTyping;
}

export function isZemaHideStories(): boolean {
  return state.hideStories;
}
