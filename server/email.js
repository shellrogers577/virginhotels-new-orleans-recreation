import process from 'node:process'
import { Resend } from 'resend'

function getResend() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    throw new Error('Email is not configured. Set RESEND_API_KEY and EMAIL_FROM.')
  }
  return new Resend(process.env.RESEND_API_KEY)
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

async function send({ to, subject, text, html }) {
  const resend = getResend()
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  })
  if (error) throw new Error(`Email delivery failed: ${error.message}`)
}

export async function sendVerificationEmail({ email, firstName, token, returnTo }) {
  const link = new URL('/verify-email', process.env.APP_ORIGIN)
  link.searchParams.set('token', token)
  if (returnTo) link.searchParams.set('returnTo', returnTo)
  const safeName = escapeHtml(firstName)
  await send({
    to: email,
    subject: 'Verify your email address',
    text: `Hi ${firstName}, verify your account: ${link.toString()}`,
    html: `<p>Hi ${safeName},</p><p><a href="${link.toString()}">Verify your email address</a></p><p>This link expires in 24 hours.</p>`,
  })
}

export async function sendPasswordResetEmail({ email, firstName, token, returnTo }) {
  const link = new URL('/reset-password', process.env.APP_ORIGIN)
  link.searchParams.set('token', token)
  if (returnTo) link.searchParams.set('returnTo', returnTo)
  const safeName = escapeHtml(firstName)
  await send({
    to: email,
    subject: 'Reset your password',
    text: `Hi ${firstName}, reset your password: ${link.toString()}`,
    html: `<p>Hi ${safeName},</p><p><a href="${link.toString()}">Reset your password</a></p><p>This link expires in 1 hour.</p>`,
  })
}
