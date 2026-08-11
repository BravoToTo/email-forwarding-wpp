import pino from 'pino'
import fs from 'fs'
import path from 'path'

function getTimestamp() {
    const now = new Date()

    const pad = (n, digits = 2) =>
        String(n).padStart(digits, '0')

    return [
        now.getFullYear(),
        pad(now.getMonth() + 1),
        pad(now.getDate())
    ].join('-') + '_' + [
        pad(now.getHours()),
        pad(now.getMinutes()),
        pad(now.getSeconds())
    ].join('-')
}

function cleanOldLogs() {
    const maxAge = (config.maxLogAgeDays ?? 7) * 24 * 60 * 60 * 1000 // days in milliseconds
    const now = Date.now()

    for (const file of fs.readdirSync(logDir)) {
        if (!file.endsWith('.log')) {
            continue
        }

        const filePath = path.join(logDir, file)
        const stats = fs.statSync(filePath)
        
        if (now - stats.mtimeMs > maxAge) {
            fs.unlinkSync(filePath)
        }
    }
}

const appDir = process.versions?.sea
    ? path.dirname(process.execPath)
    : process.cwd()

const logDir = path.join(appDir, 'logs')
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true })
}

const configPath = path.join(appDir, 'config.json')
const config = JSON.parse(
    fs.readFileSync(configPath, 'utf8')
)

cleanOldLogs()

const logFile = path.join(
    logDir,
    `${getTimestamp()}.log`
)

const fileStream = {
    write(chunk) {
        fs.appendFileSync(logFile, chunk)
    }
}

/*
 * Logger de la aplicación
 *
 * INFO+  -> consola
 * INFO+  -> archivo
 */
export const logger = pino(
    {
        level: 'info'
    },
    pino.multistream([
        {
            level: 'info',
            stream: process.stdout
        },
        {
            level: 'info',
            stream: fileStream
        }
    ])
)

/*
 * Logger de Baileys
 *
 * ERROR+ -> consola
 * INFO+  -> archivo
 */
export const baileysLogger = pino(
    {
        level: 'info'
    },
    pino.multistream([
        {
            level: 'error',
            stream: process.stderr
        },
        {
            level: 'info',
            stream: fileStream
        }
    ])
)