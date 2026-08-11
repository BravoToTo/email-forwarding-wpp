import imaps from './node_modules/imap-simple/index.js';
import { convert } from 'html-to-text';
import fs from 'fs';

export async function readMail() {
  return new Promise(async (resolve, reject) => {
    try {
      const READ_MAIL_CONFIG = JSON.parse(fs.readFileSync("config.json").toString());
      const connection = await imaps.connect(READ_MAIL_CONFIG);
      // console.log('CONNECTION SUCCESSFUL', new Date().toString());
      const box = await connection.openBox('INBOX');
      const searchCriteria = ['UNSEEN'];
      if (READ_MAIL_CONFIG.ReadFROM !== 'all') {
        searchCriteria.push(['FROM', READ_MAIL_CONFIG.ReadFROM]);
      }
      const fetchOptions = {
        bodies: ['HEADER', 'TEXT'],
        markSeen: true,
      };
      const results = await connection.search(searchCriteria, fetchOptions);
      // console.log("Cantidad de mails = ", results.length);
      let response = []
      results.forEach((res) => {
        // console.log(res);
        const text = res.parts.filter((part) => {
          return part.which === 'TEXT';
        });
        const HEADER = res.parts.filter((part) => {
          return part.which === 'HEADER';
        });
        let emailHeader = HEADER[0].body.from[0] + '\n' + HEADER[0].body.subject[0] + '\n\n'
        let emailHTML = text[0].body;
        let base64 = '';
        const base64idx = emailHTML.indexOf("base64") + 6
        if (base64idx !== 5) {
          const base64idx_end = emailHTML.indexOf("==", base64idx) + 2;
          base64 = emailHTML.slice(base64idx, base64idx_end).trim();
        }
        let emailText = convert(emailHTML);
        response.push([emailHeader, emailText, base64])
      });
      connection.end();
      resolve(response);
    } catch (error) {
      reject(new Error(error));
    }
  })
};