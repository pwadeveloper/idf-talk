// Links the deck window and the presenter window. Works over http(s) through a
// BroadcastChannel, and over file:// through the window reference, so the pair
// stays in step however the deck is opened.
function makeSync(role, onMessage) {
  let chan = null;
  try { chan = new BroadcastChannel('ixdf-deck'); } catch {}
  if (chan) chan.onmessage = (e) => { if (e.data && e.data.from !== role) onMessage(e.data); };
  addEventListener('message', (e) => { if (e.data && e.data.ixdf && e.data.from !== role) onMessage(e.data); });

  const peers = () => {
    const out = [];
    if (role === 'deck' && window.presenterWindow && !window.presenterWindow.closed) out.push(window.presenterWindow);
    if (role === 'presenter' && window.opener && !window.opener.closed) out.push(window.opener);
    return out;
  };

  return {
    send(msg) {
      const payload = { ...msg, ixdf: true, from: role };
      if (chan) { try { chan.postMessage(payload); } catch {} }
      peers().forEach((w) => { try { w.postMessage(payload, '*'); } catch {} });
    },
  };
}
