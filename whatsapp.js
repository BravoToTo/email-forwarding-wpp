import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys'
import qrcode from 'qrcode-terminal'
import { baileysLogger, logger } from './logger.js'

let currentSocket

export async function initWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('./auth_info_baileys')

    currentSocket = makeWASocket({
        auth: state,
        markOnlineOnConnect: false,
        syncFullHistory: false,
        logger: baileysLogger
    })

    currentSocket.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update
        if (qr) {
            qrcode.generate(qr, { small: true })
        }
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
            logger.error('connection closed due to', lastDisconnect?.error, ', reconnecting:', shouldReconnect)
            if (shouldReconnect) {
                initWhatsApp()
            }
        } else if (connection === 'open') {
            logger.info('opened connection')
        }
    })

    // Save credentials whenever they are updated
    currentSocket.ev.on('creds.update', saveCreds)

    return currentSocket
}

export async function sendWhatsAppMessage(chatId, message) {
    const sock = currentSocket || await initWhatsApp()

    if (typeof sock?.sendMessage !== 'function') {
        throw new Error('WhatsApp client does not expose sendMessage')
    }

    return sock.sendMessage(chatId, { text: message })
}