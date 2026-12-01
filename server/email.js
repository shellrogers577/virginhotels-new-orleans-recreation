import process from 'node:process'
import { createTransport } from 'nodemailer'
import { Resend } from 'resend'

function getSmtpTransport() {
  if (!process.env.SMTP_USER && !process.env.SMTP_PASS) return null

  const missing = ['SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM']
    .filter((name) => !process.env[name])
  if (missing.length) {
    throw new Error(`Incomplete SMTP email configuration. Set ${missing.join(', ')}.`)
  }

  const port = Number(process.env.SMTP_PORT || 465)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid port number.')
  }

  const secureSetting = process.env.SMTP_SECURE
  if (secureSetting && !['true', 'false'].includes(secureSetting.toLowerCase())) {
    throw new Error('SMTP_SECURE must be either true or false.')
  }
  const secure = secureSetting ? secureSetting.toLowerCase() === 'true' : port === 465

  return createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure,
    requireTLS: !secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

function getResend() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    throw new Error('Email is not configured. Set SMTP_USER, SMTP_PASS, and EMAIL_FROM, or set RESEND_API_KEY and EMAIL_FROM.')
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
  const smtp = getSmtpTransport()
  if (smtp) {
    await smtp.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    })
    return
  }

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

export async function sendPaymentAdminVerificationEmail({ email, firstName, token }) {
  const link = new URL('/verify-payment-admin', process.env.APP_ORIGIN)
  link.searchParams.set('token', token)
  const safeName = escapeHtml(firstName)
  await send({
    to: email,
    subject: 'Confirm staff access to reservation payments',
    text: `Hi ${firstName}, confirm this email address to manage offline reservation payments: ${link.toString()}. This link expires in 15 minutes.`,
    html: `<p>Hi ${safeName},</p><p><a href="${link.toString()}">Confirm staff access</a> to reservation payment tools.</p><p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p>`,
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
