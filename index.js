const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const BOT_NAME = "GTK -MINI";
const OWNER = "Guwanidu";
const PREFIX = ".";
async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({ logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: true });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) qrcode.generate(qr, { small: true });
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log(`✅ ${BOT_NAME} CONNECTED!`);
        }
    });
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        if (!text.startsWith(PREFIX)) return;
        const cmd = text.slice(PREFIX.length).trim().split(' ')[0].toLowerCase();
        const reply = (txt) => sock.sendMessage(from, { text: txt }, { quoted: msg });
        if (cmd === 'ping') reply('🏓 Pong! Speed: Fast\n> ' + BOT_NAME);
        if (cmd === 'menu') reply(`⚡ *${BOT_NAME}* ⚡\n\n👤 Owner: ${OWNER}\n🎮 Prefix: [ ${PREFIX} ]\n\n*COMMANDS*\n${PREFIX}ping\n${PREFIX}menu\n${PREFIX}alive\n${PREFIX}owner\n\n> © Powered by Zanta Mini`);
        if (cmd === 'alive') reply(`✅ *${BOT_NAME} is Alive!*\n\n👤 Owner: ${OWNER}\n⚡ Status: Online`);
        if (cmd === 'owner') reply(`👤 *Owner:* ${OWNER}\n\n> ${BOT_NAME}`);
    });
}
startBot();
