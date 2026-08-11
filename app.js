import { initWhatsApp, sendWhatsAppMessage } from './whatsapp.js'
import { readMail } from './readEmail.js'
import { logger } from './logger.js'
import fs from 'fs'

function decodeAccents(text) {
    text = text.replace(/=E1/g, "á")
        .replace(/=E9/g, "é")
        .replace(/=ED/g, "í")
        .replace(/=F3/g, "ó")
        .replace(/=FA/g, "ú")
        .replace(/=20/g, "")
        .replace(/=([A-Z]|[0-9]){2}/g, "");
    return text;
}

const config = JSON.parse(fs.readFileSync("./config.json").toString());

async function read() {
    try {
        const res = await readMail()

        if (res.length > 0) {
            for (const element of res) {
                const message = element[0] + decodeAccents(element[1].replace(/(<.*?>|= )/g, "").replace(/\u00a0/g, "").replace(/\n{3,}/gm, "\n\n"));
                logger.info(message);
                await sendWhatsAppMessage(config.chatId, message)
            }
        }
    } catch (err) {
        logger.error(new Date().toString(), "\nReading Mail", err);
    }

    setTimeout(read, config.ReadAgain);
}

async function main() {
    logger.info(`Email Forwarding v${globalThis.APP_VERSION ?? 'dev'}`)
    await initWhatsApp()
    read()
}

main().catch((err) => {
    logger.error(new Date().toString(), "\nApp init", err)
})

// const group_id = "120363028480948940@g.us" // Guardia
// const group_id = "120363041209920927@g.us" // Buffer