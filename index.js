const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');

const PHONE_NUMBER = '94778199719';

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['GTK-MINI', 'Chrome', '1.0.0'],
  });

  // Pairing code (only if not registered)
  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PHONE_NUMBER);
        const formatted = code?.match(/.{1,4}/g)?.join('-') || code;
        console.log(`PAIRING CODE: ${formatted}`);
      } catch (err) {
        console.log('Failed to get pairing code:', err.message);
      }
    }, 3000);
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
      console.log('BOT CONNECTED');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      console.log('Connection closed. Code:', statusCode);

      if (loggedOut) {
        console.log('Logged out. Delete the "session" folder and restart to pair again.');
      } else {
        console.log('Restarting...');
        startBot();
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg?.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      '';
    const cmd = text.trim().toLowerCase();

    if (cmd === '.alive') {
      await sock.sendMessage(from, { text: 'GTK MINI Online ✅' }, { quoted: msg });
    }

    if (cmd === '.menu') {
      const menu =
        `╭━━━ *GTK MINI* ━━━╮\n` +
        `┃ .alive - Check bot status\n` +
        `┃ .menu  - Show this menu\n` +
        `╰━━━━━━━━━━━━━━━━╯`;
      await sock.sendMessage(from, { text: menu }, { quoted: msg });
    }
  });
}

startBot();
