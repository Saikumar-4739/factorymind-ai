"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptSecret = encryptSecret;
exports.decryptSecret = decryptSecret;
exports.maskSecret = maskSecret;
const crypto = require("crypto");
function deriveKey(secret) {
    return crypto.createHash('sha256').update(secret || 'factorymind-fallback-key').digest();
}
function encryptSecret(plainText, secret) {
    if (!plainText)
        return '';
    const iv = crypto.randomBytes(12);
    const key = deriveKey(secret);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}
function decryptSecret(cipherText, secret) {
    if (!cipherText || !cipherText.includes(':'))
        return '';
    try {
        const [ivHex, tagHex, dataHex] = cipherText.split(':');
        const key = deriveKey(secret);
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
        const decrypted = Buffer.concat([
            decipher.update(Buffer.from(dataHex, 'hex')),
            decipher.final(),
        ]);
        return decrypted.toString('utf8');
    }
    catch {
        return '';
    }
}
function maskSecret(value) {
    if (!value)
        return '';
    if (value.length <= 8)
        return '••••••••';
    return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}
//# sourceMappingURL=crypto.util.js.map