const PAYMENT_SUPPORT_EMAIL = 'radobeast719@gmail.com'

const roomNames = {
  'chamber-king': 'Chamber King',
  'chamber-double': 'Chamber Double',
  'grand-chamber-suite': 'Grand Chamber Suite',
}

function formatDate(value) {
  if (!value) return 'Not provided'
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(`${value}T12:00:00`))
}

export function createPaymentProofEmailLink(reservation, user) {
  const subject = `Payment question or proof - reservation ${reservation.id}`
  const body = [
    'Hello Virgin Hotels New Orleans,',
    '',
    'I am contacting you about payment for this reservation request.',
    `Reservation ID: ${reservation.id}`,
    `Guest: ${[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Not provided'}`,
    `Account email: ${user.email || 'Not provided'}`,
    `Room: ${roomNames[reservation.roomId] || 'Room'}`,
    `Check-in: ${formatDate(reservation.checkIn)}`,
    `Check-out: ${formatDate(reservation.checkOut)}`,
    `Rooms: ${reservation.rooms}`,
    `Estimated total: $${reservation.estimatedTotal}`,
    '',
    'If I have already paid, I will attach the payment receipt or confirmation and include the payment method/reference.',
    'I understand this email does not mark the reservation as paid; payment remains awaiting verification until the hotel confirms receipt.',
  ].join('\n')

  return `mailto:${PAYMENT_SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
