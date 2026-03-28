import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'

const SCRYPT_PREFIX = 'scrypt'
const SCRYPT_KEY_LENGTH = 64

function safeCompare(left: string, right: string) {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)

  if (leftBuffer.length !== rightBuffer.length) {
    return false
  }

  return timingSafeEqual(leftBuffer, rightBuffer)
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex')
  return `${SCRYPT_PREFIX}$${salt}$${hash}`
}

export function isLegacyPassword(storedPassword: string) {
  return !storedPassword.startsWith(`${SCRYPT_PREFIX}$`)
}

export function verifyPassword(
  password: string,
  storedPassword: string,
) {
  if (isLegacyPassword(storedPassword)) {
    return safeCompare(storedPassword, password)
  }

  const [prefix, salt, expectedHash] = storedPassword.split('$')
  if (!prefix || !salt || !expectedHash || prefix !== SCRYPT_PREFIX) {
    return false
  }

  const derivedHash = scryptSync(
    password,
    salt,
    SCRYPT_KEY_LENGTH,
  ).toString('hex')

  return safeCompare(expectedHash, derivedHash)
}

export const hashAdminPassword = hashPassword
export const isLegacyAdminPassword = isLegacyPassword
export const verifyAdminPassword = verifyPassword
