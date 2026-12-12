
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason
} from '@whiskeysockets/baileys';

import pino from 'pino';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const preguntar = (texto) =>
  new Promise(resolve => rl.question(texto, resolve));

async function iniciarChapy() {
  console.log('🤖 CHAPY BOT iniciando...');

  const numero = await preguntar(
    '📱 Escribe el número de WhatsApp con código de país, sin +: '
  );

  const { state, saveCreds } =
    await useMultiFileAuthState('./sesion');

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false
  });

  sock.ev.on('creds.update', saveCreds);

  if (!state.creds.registered) {
    const codigo = await sock.requestPairingCode(numero.trim());
    console.log('🔐 Código de vinculación:', codigo);
  }

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const chat = msg.key.remoteJid;
    const texto =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text || '';

    const comando = texto.trim().toLowerCase();

    if (comando === '.hola') {
      await sock.sendMessage(chat, {
        text: '¡Hola! 👋 Soy CHAPY BOT. ¿En qué puedo ayudarte?'
      });
    }

    if (comando === '.ping') {
      await sock.sendMessage(chat, {
        text: '🏓 ¡Pong! CHAPY BOT está activo.'
      });
    }

    if (comando === '.menu') {
      await sock.sendMessage(chat, {
        text: `🤖 *CHAPY BOT*

📌 *MENÚ PRINCIPAL*

👋 .hola
🏓 .ping
📋 .menu

✨ ¡Tu asistente de WhatsApp!`
      });
    }
  });

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log('✅ CHAPY BOT conectado a WhatsApp');
    }

    if (connection === 'close') {
      console.log('⚠️ Conexión cerrada. Reinicia CHAPY BOT.');
    }
  });
}

iniciarChapy().catch(console.error);
  
