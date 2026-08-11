import imaps from './node_modules/imap-simple/index.js'
import { convert } from 'html-to-text'
import fs from 'fs'

function loadConfig() {
  return JSON.parse(
    fs.readFileSync('./config.json', 'utf8')
  )
}

export async function readMail() {
  const READ_MAIL_CONFIG = loadConfig()

  const connection = await imaps.connect(READ_MAIL_CONFIG)

  try {
    await connection.openBox('INBOX')

    const searchCriteria = ['UNSEEN']

    if (READ_MAIL_CONFIG.ReadFROM !== 'all') {
      searchCriteria.push(['FROM', READ_MAIL_CONFIG.ReadFROM])
    }

    const fetchOptions = {
      bodies: ['HEADER', 'TEXT'],
      markSeen: false
    }

    const results = await connection.search(
      searchCriteria,
      fetchOptions
    )

    const response = []

    for (const res of results) {
      const text = res.parts.find(
        part => part.which === 'TEXT'
      )

      const header = res.parts.find(
        part => part.which === 'HEADER'
      )

      const emailHeader =
        header.body.from[0] +
        '\n' +
        header.body.subject[0] +
        '\n\n'

      const emailHTML = text.body

      let base64 = ''

      const base64idx = emailHTML.indexOf('base64') + 6

      if (base64idx !== 5) {
        const base64idx_end =
          emailHTML.indexOf('==', base64idx) + 2

        base64 = emailHTML
          .slice(base64idx, base64idx_end)
          .trim()
      }

      const emailText = convert(emailHTML)

      response.push({
        uid: res.attributes.uid,
        emailHeader,
        emailText,
        base64
      })
    }

    return response

  } finally {
    connection.end()
  }
}

export async function markEmailAsRead(uids) {
  const READ_MAIL_CONFIG = loadConfig()

  const connection = await imaps.connect(READ_MAIL_CONFIG)

  try {
    const box = await connection.openBox('INBOX')

    await connection.addFlags(
      uids,
      '\\Seen'
    )

  } finally {
    connection.end()
  }
}