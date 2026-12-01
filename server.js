// server.js
const { WebcastPushConnection } = require('tiktok-live-connector');
const { WebSocketServer }       = require('ws');

const PORT = process.env.PORT || 8080;
const wss  = new WebSocketServer({ port: PORT });
console.log(`[server] jalan di port ${PORT}`);

wss.on('connection', (socket) => {
  let tiktok = null;

  socket.on('message', async (raw) => {
    let data;
    try { data = JSON.parse(raw); } catch { return; }

    if (data.type !== 'connect') return;
    const username = data.username.replace(/^@/, '');
    console.log(`[server] join live → @${username}`);

    if (tiktok) { try { tiktok.disconnect(); } catch {} }

    tiktok = new WebcastPushConnection(username);

    tiktok.on('gift', (g) => {
      if (g.giftType === 1 && !g.repeatEnd) return;
      socket.send(JSON.stringify({
        type:     'gift',
        username: g.uniqueId,
        avatar:   g.uniqueId[0].toUpperCase(),
        gift:     g.giftName,
        coins:    g.diamondCount * (g.repeatCount || 1),
      }));
    });

    tiktok.on('error', (err) => {
      socket.send(JSON.stringify({ type: 'error', message: err.message }));
    });

    try {
      await tiktok.connect();
      socket.send(JSON.stringify({ type: 'connected', username }));
      console.log(`[server] connected → @${username}`);
    } catch (err) {
      socket.send(JSON.stringify({ type: 'error', message: `Gagal: ${err.message}` }));
    }
  });

  socket.on('close', () => {
    if (tiktok) { try { tiktok.disconnect(); } catch {} }
  });
});