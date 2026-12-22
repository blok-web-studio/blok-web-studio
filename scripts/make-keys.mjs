/* Prints fresh secrets for the server settings. Run with: npm run keys */
import crypto from 'node:crypto'

const ec = crypto.createECDH('prime256v1')
ec.generateKeys()
console.log(`BRIEF_IP_SALT=${crypto.randomBytes(32).toString('hex')}
ADMIN_PASSWORD=${crypto.randomBytes(18).toString('base64url')}
VAPID_PUBLIC_KEY=${ec.getPublicKey('base64url')}
VAPID_PRIVATE_KEY=${ec.getPrivateKey('base64url')}`)
