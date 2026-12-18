const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'info' }),
        printQRInTerminal: false,
        browser: ['GTK-MINI', 'Chrome', '1.0.0']
    });

    sock.ev.on('creds.update', saveCreds);

    // Pairing Code - Number එක මාරු කරන්න එපා, මේක ඔයාගේ Number එක
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode('94778199719');
                console.log('====================');
                console.log('PAIRING CODE: ' + code);
                console.log('====================');
            } catch (e) {
                console.log('Pairing Error:', e.message);
            }
        }, 3000);
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        console.log('Connection:', connection);
        if (connection === 'close') {
            console.log('Closed, restarting...');
            startBot();
        } else if (connection === 'open') {
            console.log('BOT CONNECTED! GTK MINI ONLINE ✅');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message) return;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        console.log('Message:', text);
        if (text === '.alive') {
            await sock.sendMessage(msg.key.remoteJid, { text: 'GTK MINI Online ✅' });
        }
        if (text === '.menu') {
            await sock.sendMessage(msg.key.remoteJid, { text: 'GTK MINI MENU\n.alive\n.menu' });
        }
                    });
}
startBot();
