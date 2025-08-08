import { Flight } from '@/lib/types/flight';

interface CalendarEvent {
  title: string;
  details: string;
  location: string;
  startTime: string;
  endTime: string;
  url?: string;
}

export class CalendarService {
  /**
   * Generate Google Calendar URL for a single flight
   */
  static generateGoogleCalendarUrl(flight: Flight): string {
    const event = this.createCalendarEvent(flight);

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${this.formatDateForGoogle(
        event.startTime
      )}/${this.formatDateForGoogle(event.endTime)}`,
      details: event.details,
      location: event.location,
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  /**
   * Generate ICS file content for multiple flights
   */
  static generateICSFile(flights: Flight[]): string {
    const events = flights.map((flight) => this.createICSEvent(flight));

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Flight Manager//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');

    return icsContent;
  }

  /**
   * Download ICS file with all flights
   */
  static downloadICSFile(flights: Flight[], filename = 'flights.ics'): void {
    const icsContent = this.generateICSFile(flights);
    const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Create calendar event object from flight
   */
  private static createCalendarEvent(flight: Flight): CalendarEvent {
    const title = `✈️ ${flight.airline} ${flight.flight_number}: ${flight.departure_airport} → ${flight.arrival_airport}`;

    const details = [
      `Flight: ${flight.airline} ${flight.flight_number}`,
      `Status: ${flight.status}`,
      flight.passenger_name && flight.passenger_name !== 'Unknown Passenger'
        ? `Passenger: ${flight.passenger_name}`
        : '',
      flight.seat ? `Seat: ${flight.seat}` : '',
      flight.class ? `Class: ${flight.class}` : '',
      flight.confirmation_number
        ? `Confirmation: ${flight.confirmation_number}`
        : '',
      flight.departure_terminal
        ? `Departure Terminal: ${flight.departure_terminal}`
        : '',
      flight.departure_gate ? `Departure Gate: ${flight.departure_gate}` : '',
      flight.arrival_terminal
        ? `Arrival Terminal: ${flight.arrival_terminal}`
        : '',
      flight.arrival_gate ? `Arrival Gate: ${flight.arrival_gate}` : '',
      '',
      '📱 Remember to check in 24 hours before departure',
      flight.check_in_url ? `Check-in: ${flight.check_in_url}` : '',
      flight.manage_booking_url
        ? `Manage booking: ${flight.manage_booking_url}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const location = `${flight.departure_airport} Airport`;

    // Add buffer time (2 hours before departure for check-in/security)
    const bufferTime = 2 * 60 * 60 * 1000; // 2 hours in milliseconds
    const startTime = new Date(
      new Date(flight.departure_time).getTime() - bufferTime
    ).toISOString();
    const endTime = flight.arrival_time;

    return {
      title,
      details,
      location,
      startTime,
      endTime,
    };
  }

  /**
   * Create ICS event format for a flight
   */
  private static createICSEvent(flight: Flight): string {
    const event = this.createCalendarEvent(flight);
    const uid = `${flight.id}@flightmanager.com`;
    const now = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${now}`,
      `DTSTART:${this.formatDateForICS(event.startTime)}`,
      `DTEND:${this.formatDateForICS(event.endTime)}`,
      `SUMMARY:${event.title}`,
      `DESCRIPTION:${event.details.replace(/\n/g, '\\n')}`,
      `LOCATION:${event.location}`,
      'STATUS:CONFIRMED',
      'SEQUENCE:0',
      'BEGIN:VALARM',
      'TRIGGER:-PT24H',
      'ACTION:DISPLAY',
      'DESCRIPTION:Flight reminder - Check in now!',
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT2H',
      'ACTION:DISPLAY',
      'DESCRIPTION:Flight departure in 2 hours!',
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  }

  /**
   * Format date for Google Calendar URL
   */
  private static formatDateForGoogle(dateString: string): string {
    return new Date(dateString)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  }

  /**
   * Format date for ICS file
   */
  private static formatDateForICS(dateString: string): string {
    return new Date(dateString)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, 'Z');
  }

  /**
   * Open Google Calendar with flight event
   */
  static addToGoogleCalendar(flight: Flight): void {
    const url = this.generateGoogleCalendarUrl(flight);
    window.open(url, '_blank');
  }

  /**
   * Generate reminder text for flight
   */
  static generateFlightReminder(flight: Flight): string {
    const departureDate = new Date(flight.departure_time);
    const now = new Date();
    const hoursUntilFlight = Math.floor(
      (departureDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    );

    if (hoursUntilFlight < 0) {
      return 'Flight has departed';
    } else if (hoursUntilFlight < 2) {
      return '🚨 Depart for airport now!';
    } else if (hoursUntilFlight < 24) {
      return '⏰ Check in now!';
    } else if (hoursUntilFlight < 48) {
      return '📅 Flight tomorrow';
    } else {
      const days = Math.floor(hoursUntilFlight / 24);
      return `📅 ${days} days until flight`;
    }
  }
}
