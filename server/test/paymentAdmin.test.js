import { test } from 'node:test'
import assert from 'node:assert/strict'
import { env } from 'node:process'
import {
  hasPaymentAdminAccess,
  matchesPaymentAdminAccessCode,
  paymentAdminAccessCodeDigest,
} from '../paymentAdmin.js'

test('payment admin access codes are allowlisted, session-bound, and revoked on rotation', () => {
  const previousEmails = env.PAYMENT_ADMIN_EMAILS
  const previousCode = env.PAYMENT_ADMIN_ACCESS_CODE
  try {
    env.PAYMENT_ADMIN_EMAILS = 'staff@example.test'
    env.PAYMENT_ADMIN_ACCESS_CODE = 'test-code-that-is-long-enough-for-security'
    const digest = paymentAdminAccessCodeDigest()

    assert.ok(digest)
    assert.equal(matchesPaymentAdminAccessCode('wrong-code', digest), false)
    assert.equal(matchesPaymentAdminAccessCode(env.PAYMENT_ADMIN_ACCESS_CODE, digest), true)
    assert.equal(hasPaymentAdminAccess('staff@example.test', 'user-1', {}, null), false)
    assert.equal(hasPaymentAdminAccess('other@example.test', 'user-1', {
      paymentAdminAccessVerifiedFor: 'user-1',
      paymentAdminAccessCodeDigest: digest,
    }, null), false)
    assert.equal(hasPaymentAdminAccess('staff@example.test', 'user-1', {
      paymentAdminAccessVerifiedFor: 'user-1',
      paymentAdminAccessCodeDigest: digest,
    }, null), true)

    env.PAYMENT_ADMIN_ACCESS_CODE = 'rotated-code-that-is-long-enough-for-security'
    assert.equal(hasPaymentAdminAccess('staff@example.test', 'user-1', {
      paymentAdminAccessVerifiedFor: 'user-1',
      paymentAdminAccessCodeDigest: digest,
    }, null), false)
    assert.equal(hasPaymentAdminAccess('staff@example.test', 'user-1', {}, new Date()), true)

    env.PAYMENT_ADMIN_ACCESS_CODE = 'too-short'
    assert.equal(paymentAdminAccessCodeDigest(), null)
  } finally {
    if (previousEmails === undefined) delete env.PAYMENT_ADMIN_EMAILS
    else env.PAYMENT_ADMIN_EMAILS = previousEmails
    if (previousCode === undefined) delete env.PAYMENT_ADMIN_ACCESS_CODE
    else env.PAYMENT_ADMIN_ACCESS_CODE = previousCode
  }
})
