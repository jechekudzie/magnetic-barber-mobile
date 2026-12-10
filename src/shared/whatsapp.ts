import type { Appointment } from '@shared/types';

/**
 * The WhatsApp message a client sends the shop about a booking.
 *
 * It carries the booking's own link, so whoever reads it at the shop taps
 * straight through to the booking instead of typing the reference into a
 * search. The link's id is unguessable, which is what makes it safe to send.
 */
export function bookingMessage(appointment: Appointment): string {
    return [
        `Hi Magnetic, this is about booking ${appointment.reference} on ${appointment.when_label}.`,
        '',
        `Open the booking: ${appointment.url}`,
    ].join('\n');
}

export function bookingWhatsAppUrl(whatsappLink: string, appointment: Appointment): string {
    return `${whatsappLink}?text=${encodeURIComponent(bookingMessage(appointment))}`;
}
