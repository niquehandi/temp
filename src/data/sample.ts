// Sample data, generated relative to "now" so the demo always shows a real
// today and tomorrow. Replace with real connectors (see sources.ts).
import type { DataSnapshot, OpsRequest } from './types'
import { dayKey } from './selectors'

export function buildSample(now = new Date()): DataSnapshot {
  /** ISO datetime `dayOffset` days from today at HH:MM local time. */
  const at = (dayOffset: number, hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number)
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, h, m).toISOString()
  }
  const day = (dayOffset: number) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset))
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString()

  const properties = [
    { pid: 'PID-101', name: 'Sukhumvit 24 · 12A', area: 'Khlong Toei' },
    { pid: 'PID-102', name: 'Thonglor Loft 3', area: 'Watthana' },
    { pid: 'PID-103', name: 'Ari Garden House', area: 'Phaya Thai' },
    { pid: 'PID-104', name: 'Sathorn Suite 8F', area: 'Sathorn' },
    { pid: 'PID-105', name: 'Riverside 21B', area: 'Bang Rak' },
  ]

  const stays: DataSnapshot['stays'] = [
    { id: 'S-1001', pid: 'PID-101', guest: 'Marco Rossi', guests: 2, checkIn: at(-4, '15:00'), checkOut: at(0, '10:00'), channel: 'Booking.com' },
    { id: 'S-1002', pid: 'PID-101', guest: 'Emma Laurent', guests: 2, checkIn: at(0, '14:00'), checkOut: at(4, '11:00'), channel: 'Airbnb' },
    { id: 'S-2001', pid: 'PID-102', guest: 'Kenji Mori', guests: 1, checkIn: at(-3, '15:00'), checkOut: at(0, '11:00'), channel: 'Airbnb' },
    { id: 'S-2002', pid: 'PID-102', guest: 'Priya Shah', guests: 3, checkIn: at(0, '15:00'), checkOut: at(3, '11:00'), channel: 'Direct' },
    { id: 'S-3001', pid: 'PID-103', guest: 'Lucas Brandt', guests: 4, checkIn: at(-5, '15:00'), checkOut: at(1, '12:00'), channel: 'Airbnb' },
    { id: 'S-3002', pid: 'PID-103', guest: 'Sofia Almeida', guests: 2, checkIn: at(2, '15:00'), checkOut: at(6, '11:00'), channel: 'Booking.com' },
    { id: 'S-4001', pid: 'PID-104', guest: 'The Nguyen family', guests: 3, checkIn: at(1, '14:00'), checkOut: at(6, '11:00'), channel: 'Airbnb' },
    { id: 'S-5001', pid: 'PID-105', guest: 'Hannah Weber', guests: 2, checkIn: at(-4, '15:00'), checkOut: at(1, '10:00'), channel: 'Booking.com' },
    { id: 'S-5002', pid: 'PID-105', guest: 'Daniel Kim', guests: 4, checkIn: at(1, '15:00'), checkOut: at(5, '11:00'), channel: 'Airbnb' },
  ]

  const cleaning: DataSnapshot['cleaning'] = [
    { id: 'C-1', pid: 'PID-101', date: day(0), status: 'done', cleaner: 'Nok', note: 'Cleaned at 11:40' },
    { id: 'C-2', pid: 'PID-102', date: day(0), status: 'assigned', cleaner: 'Pim', note: 'Same-day turnover · not started' },
    { id: 'C-3', pid: 'PID-103', date: day(1), status: 'unassigned', note: 'No cleaner assigned' },
    { id: 'C-4', pid: 'PID-104', date: day(1), status: 'assigned', cleaner: 'Ploy', note: 'Pre-arrival clean confirmed' },
    { id: 'C-5', pid: 'PID-105', date: day(1), status: 'unassigned', note: 'Same-day turnover · no cleaner yet' },
    { id: 'C-6', pid: 'PID-103', date: day(2), status: 'assigned', cleaner: 'Nok', note: 'Deep clean before next guest' },
  ]

  const charges: DataSnapshot['charges'] = [
    { pid: 'PID-101', status: 'paid', amountThb: 4200 },
    { pid: 'PID-102', status: 'due', amountThb: 3600, due: day(8) },
    { pid: 'PID-103', status: 'overdue', amountThb: 5800, due: day(-5) },
    { pid: 'PID-104', status: 'paid', amountThb: 4900 },
    { pid: 'PID-105', status: 'due', amountThb: 3900, due: day(14) },
  ]

  const kb: DataSnapshot['kb'] = [
    { id: 'K-1', pid: 'PID-101', title: 'Linen & towels', text: 'Spare towels in the hallway cabinet, level 3. Key card at the lobby desk.' },
    { id: 'K-2', pid: 'PID-102', title: 'Extra bed', text: 'Folding bed in building storage room B. Ask the juristic office before 17:00.' },
    { id: 'K-3', pid: 'PID-102', title: 'Parking', text: 'One visitor slot, register plate with security.' },
    { id: 'K-4', pid: 'PID-103', title: 'Access', text: 'Gate code is in the secure vault. Garden service on Tuesdays.' },
    { id: 'K-5', pid: 'PID-103', title: 'Air-con', text: 'Bedroom unit serviced by CoolAir (contact in vault). Last service 4 months ago.' },
    { id: 'K-6', pid: 'PID-104', title: 'Baby equipment', text: 'Cot and high chair come from shared stock. Book one day ahead.' },
    { id: 'K-7', pid: 'PID-105', title: 'Appliances', text: 'Spare kettle and toaster in the Bang Rak store room. Pool closed Mondays.' },
  ]

  const sources: DataSnapshot['sources'] = [
    { id: 'hospitable', label: 'Hospitable', feeds: 'Bookings & guest chats', state: 'ok', lastSync: hoursAgo(0.1) },
    { id: 'line', label: 'LINE', feeds: 'PID operation groups', state: 'stale', lastSync: hoursAgo(3.2), message: 'Last update over 3 hours ago. Bot not yet added to the PID-105 group.' },
    { id: 'turno', label: 'Turno', feeds: 'Cleaning status', state: 'not_connected', message: 'Waiting for Turno to approve API access. Cleaning status shown is sample data.' },
    { id: 'notion', label: 'Notion', feeds: 'Service charges', state: 'ok', lastSync: hoursAgo(1) },
    { id: 'supabase', label: 'Knowledge base', feeds: 'Property notes', state: 'ok', lastSync: hoursAgo(0.5) },
  ]

  const ai = (sentAt: string, extra: OpsRequest['history'] = []): OpsRequest['history'] => [
    { at: sentAt, by: 'AI', action: 'created', note: 'Found in chat' },
    ...extra,
  ]

  const requests: OpsRequest[] = [
    {
      id: 'R-1', pid: 'PID-102', stayId: 'S-2002', requester: { type: 'guest', name: 'Priya Shah' },
      title: 'Extra bed for a third guest', neededBy: at(0, '15:00'), source: 'hospitable',
      details: 'Host replied “Sure, we’ll arrange it.” No Turno task found.',
      originalMessage: { text: 'My sister is joining us after all, could we get an extra bed?', sentAt: at(-25, '19:12'), link: '#' },
      status: 'open', assignee: 'Beam', createdBy: 'AI', createdAt: at(-25, '19:20'),
      history: ai(at(-25, '19:20'), [{ at: at(-1, '09:10'), by: 'Fon', action: 'assigned', note: 'Assigned to Beam' }]),
    },
    {
      id: 'R-2', pid: 'PID-101', stayId: 'S-1002', requester: { type: 'guest', name: 'Emma Laurent' },
      title: '2 extra towels', neededBy: at(0, '14:00'), source: 'hospitable', details: 'No reply found.',
      originalMessage: { text: 'Can we have two more towels? We’ll be coming from the beach.', sentAt: at(-9, '08:40'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-9, '08:45'), history: ai(at(-9, '08:45')),
    },
    {
      id: 'R-3', pid: 'PID-104', stayId: 'S-4001', requester: { type: 'guest', name: 'The Nguyen family' },
      title: 'Baby cot and high chair', neededBy: at(1, '14:00'), source: 'hospitable',
      details: 'Host replied “Yes.” Not in the cleaner checklist.',
      originalMessage: { text: 'We’re travelling with our 1-year-old. Is a cot and high chair possible?', sentAt: at(-65, '21:03'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-65, '21:10'), history: ai(at(-65, '21:10')),
    },
    {
      id: 'R-4', pid: 'PID-103', stayId: 'S-3001', requester: { type: 'guest', name: 'Lucas Brandt' },
      title: 'Late check-out at 12:00, cleaner to start after', neededBy: at(1, '10:00'), source: 'hospitable',
      details: 'Approved by host. Cleaner start time needs checking.',
      originalMessage: { text: 'Our flight is late, can we leave at 1pm? … Actually noon is fine if 1 is too late.', sentAt: at(-2, '17:30'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-2, '17:35'),
      needsReview: { reason: 'Guest first asked for 13:00, then wrote “noon is fine”. AI changed the request to 12:00. Please confirm.' },
      history: ai(at(-2, '17:35'), [{ at: at(-2, '18:02'), by: 'AI', action: 'updated_by_ai', note: 'Time changed 13:00 → 12:00 after a follow-up message' }]),
    },
    {
      id: 'R-5', pid: 'PID-103', requester: { type: 'owner', name: 'Khun Somchai' },
      title: 'Check the bedroom air-con before the next guest', neededBy: at(2, '12:00'), source: 'line',
      details: 'No follow-up found in the group.',
      originalMessage: { text: 'Please have someone check the bedroom air-con before the next booking.', sentAt: at(-18, '10:15'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-18, '10:20'), history: ai(at(-18, '10:20')),
    },
    {
      id: 'R-6', pid: 'PID-104', requester: { type: 'owner', name: 'Khun Malee' },
      title: 'Replace the bathroom light bulb', neededBy: at(1, '12:00'), source: 'line',
      originalMessage: { text: 'ฝากเปลี่ยนหลอดไฟห้องน้ำด้วยนะคะ ก่อนแขกเข้า', sentAt: at(-6, '13:48'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-6, '13:50'),
      needsReview: { reason: 'Message in Thai. AI read it as “Please replace the bathroom light bulb before the guest arrives.” Check the translation.' },
      history: ai(at(-6, '13:50')),
    },
    {
      id: 'R-7', pid: 'PID-105', stayId: 'S-5002', requester: { type: 'guest', name: 'Daniel Kim' },
      title: 'Something for the kids (unclear)', neededBy: at(1, '15:00'), source: 'hospitable',
      originalMessage: { text: 'We’re bringing the kids, anything you can do to make it easier would be great!', sentAt: at(-12, '22:05'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-12, '22:10'),
      needsReview: { reason: 'Vague. Could mean a cot, a high chair, toys or extra bedding. Ask the guest.' },
      history: ai(at(-12, '22:10')),
    },
    {
      id: 'R-8', pid: 'PID-105', stayId: 'S-5001', requester: { type: 'guest', name: 'Hannah Weber' },
      title: 'Replace broken kettle', neededBy: at(-1, '18:00'), source: 'manual', channel: 'whatsapp',
      details: 'Guest sent a photo of the kettle on WhatsApp. It doesn’t switch on.',
      originalMessage: { text: 'Hi! The kettle in the kitchen doesn’t turn on, could someone bring a new one?', sentAt: at(-1, '09:30') },
      status: 'open', assignee: 'Mint', createdBy: 'Fon', createdAt: at(-1, '09:34'),
      history: [
        { at: at(-1, '09:34'), by: 'Fon', action: 'created', note: 'Added manually · WhatsApp' },
        { at: at(-1, '09:35'), by: 'Fon', action: 'assigned', note: 'Assigned to Mint' },
      ],
    },
    {
      id: 'R-9', pid: 'PID-101', stayId: 'S-1002', requester: { type: 'guest', name: 'Emma Laurent' },
      title: 'Flowers in the room for their anniversary', neededBy: at(3, '18:00'), source: 'hospitable',
      details: 'Possible paid extra.',
      originalMessage: { text: 'It’s our 10th anniversary during the stay. Could you arrange some flowers in the room on the 3rd evening? Happy to pay.', sentAt: at(-40, '11:22'), link: '#' },
      status: 'open', createdBy: 'AI', createdAt: at(-40, '11:30'), history: ai(at(-40, '11:30')),
    },
    {
      id: 'R-10', pid: 'PID-101', stayId: 'S-1001', requester: { type: 'guest', name: 'Marco Rossi' },
      title: 'Early check-in at 11:00', neededBy: at(-4, '11:00'), source: 'hospitable',
      originalMessage: { text: 'We land early, is 11am check-in possible?', sentAt: at(-7, '07:55'), link: '#' },
      status: 'done', createdBy: 'AI', createdAt: at(-7, '08:00'),
      history: ai(at(-7, '08:00'), [{ at: at(-4, '10:50'), by: 'Fon', action: 'done', note: 'Unit ready at 10:45' }]),
    },
    {
      id: 'R-11', pid: 'PID-102', stayId: 'S-2001', requester: { type: 'guest', name: 'Kenji Mori' },
      title: 'Restaurant recommendations', neededBy: at(-2, '18:00'), source: 'hospitable',
      originalMessage: { text: 'Any good ramen places nearby?', sentAt: at(-2, '16:10'), link: '#' },
      status: 'dismissed', createdBy: 'AI', createdAt: at(-2, '16:15'),
      history: ai(at(-2, '16:15'), [{ at: at(-2, '16:40'), by: 'Beam', action: 'dismissed', note: 'Not an operations request' }]),
    },
  ]

  return { properties, stays, cleaning, charges, kb, sources, requests, staff: ['Fon', 'Beam', 'Mint', 'Arm'] }
}
