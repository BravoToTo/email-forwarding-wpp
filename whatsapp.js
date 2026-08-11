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

    currentSocket.ev.process(async (events) => {
        if (events['connection.update']) {
            const { connection, lastDisconnect, qr } = events['connection.update']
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
        }

        if (events['creds.update']) {
            await saveCreds()
        }
    })

    return currentSocket
}

export async function sendWhatsAppMessage(chatId, message) {
    const sock = currentSocket || await initWhatsApp()

    if (typeof sock?.sendMessage !== 'function') {
        throw new Error('WhatsApp client does not expose sendMessage')
    }

    try {
        const result = await sock.sendMessage(chatId, { text: message })

        logger.info({
            messageId: result?.key?.id,
            chatId
        }, 'WhatsApp message sent')

        return result

    } catch (error) {
        logger.error({
            error,
            chatId
        }, 'WhatsApp message failed')

        throw error
    }
}