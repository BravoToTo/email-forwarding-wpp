import { initWhatsApp, sendWhatsAppMessage } from './whatsapp.js'
import { readMail, markEmailAsRead } from './readEmail.js'
import { logger } from './logger.js'
import fs from 'fs'

const config = JSON.parse(fs.readFileSync("./config.json").toString());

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

async function read() {
    try {
        const emails = await readMail()

        if (emails.length > 0) {
            const successfullySent = []
            for (const email of emails) {
                const message = email.emailHeader + decodeAccents(email.emailText.replace(/(<.*?>|= )/g, "").replace(/\u00a0/g, "").replace(/\n{3,}/gm, "\n\n"));
                logger.info(message);
                try {
                    await sendWhatsAppMessage(
                        config.chatId,
                        message
                    )

                    successfullySent.push(email.uid)

                    logger.info(
                        {
                            uid: email.uid
                        },
                        'Email marked as read'
                    )

                } catch (error) {
                    logger.error(
                        {
                            uid: email.uid,
                            error
                        },
                        'Email was not marked as read because WhatsApp sending failed'
                    )
                }
            }
            if (successfullySent.length > 0) {
                await markEmailAsRead(successfullySent)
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