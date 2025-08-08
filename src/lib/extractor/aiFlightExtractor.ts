import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';

import { ExtractionResult, Flight } from '@/lib/types/flight';

export class AIFlightExtractor {
  private anthropic: Anthropic | null = null;

  constructor(apiKey?: string) {
    if (apiKey) {
      this.anthropic = new Anthropic({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true,
      });
    }
  }

  async extractFlightFromRawEmail(
    emailData: any,
    index: number
  ): Promise<ExtractionResult> {
    if (!this.anthropic) {
      throw new Error('Anthropic API key not configured');
    }

    try {
      const emailJson = JSON.stringify(emailData, null, 2)
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/[\u2026]/g, '...')
        .replace(/[\u00A0]/g, ' ')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/[^\x20-\x7E\n\r\t]/g, '');

      const systemPrompt = `You are an expert at extracting flight information from emails. Your goal is to find ALL flight details, even if they're partial or scattered across the email.

IMPORTANT: Be VERY liberal in identifying flight-related content. If an email mentions ANY of these, it likely contains flight information:
- Airlines (any airline name or code like AA, DL, UA, WN, B6, AS, NK, F9, etc.)
- Airport codes (3-letter codes like JFK, LAX, ORD, ATL, DFW, etc.)
- Flight numbers (any pattern like "Flight 123", "AA123", "DL 456", etc.)
- Confirmation/Record locator codes (usually 6 characters alphanumeric)
- Words like: flight, booking, itinerary, boarding, gate, terminal, departure, arrival, check-in
- Dates and times in context of travel
- Seat numbers (like 12A, 23F, etc.)
- E-ticket numbers (13-digit numbers starting with airline code)

Search EVERYWHERE in the email:
- Subject line (often contains flight info)
- From/sender field (airline emails)
- Body text (plain text content)
- HTML content (rendered email content)
- Nested JSON properties
- Arrays and sub-objects
- Any field name containing: subject, body, text, html, content, message, payload

MULTIPLE FLIGHTS: An email may contain multiple flights (round trips, connections, multi-city). Extract ALL of them as separate flights.

For each flight found, extract:
- airline: Full airline name or code
- flight_number: Flight number with airline code
- departure_airport: 3-letter airport code
- departure_gate: Gate number
- departure_terminal: Terminal
- arrival_airport: 3-letter airport code
- arrival_gate: Gate number
- arrival_terminal: Terminal
- departure_time: ISO 8601 format (try to parse dates/times)
- arrival_time: ISO 8601 format
- seat: Seat assignment
- confirmation_number: Booking/confirmation code
- ticket_number: E-ticket number
- status: "Scheduled", "Delayed", "Cancelled", or "Unknown"
- passenger_name: Passenger name
- class: "Economy", "Business", "First", or "Premium Economy"
- check_in_url: Check-in URL
- manage_booking_url: Booking management URL
- boarding_pass_url: Boarding pass URL

PARTIAL DATA IS OK: Even if you can only find a few fields, still return the flight.

Return JSON format:
{
  "found_flight": true/false,
  "flights": [
    {
      // First flight data
    },
    {
      // Second flight data (if multiple flights)
    }
  ],
  "confidence": "high" | "medium" | "low",
  "debug_info": "Brief note about what you found"
}

If no flight information found:
{
  "found_flight": false,
  "flights": [],
  "confidence": "none",
  "debug_info": "Reason why no flight was found"
}`;

      const userPrompt = `Analyze this email for flight information. Be thorough and extract ALL flights (outbound, return, connections):

${emailJson}

Remember:
1. Check ALL fields, especially subject, from, body, html, text, content, message
2. Extract MULTIPLE flights if present (round trips have 2+ flights)
3. Even partial flight info is valuable - extract what you can
4. Common patterns: "Flight AA123", "Confirmation: ABC123", dates with times
5. Airlines may use different formats - be flexible`;

      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        temperature: 0.1,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: userPrompt,
          },
        ],
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected response type');
      }

      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON in response');
      }

      const result = JSON.parse(jsonMatch[0]);

      if (!result.found_flight || (!result.flights && !result.flight_data)) {
        return {
          email_id: `email-${index}`,
          flights: [],
          success: false,
          error: result.debug_info || 'No flight information found in email',
        };
      }

      // Handle both single flight_data and multiple flights array
      const flightsArray =
        result.flights || (result.flight_data ? [result.flight_data] : []);
      const extractedFlights: Flight[] = [];

      for (const flightData of flightsArray) {
        // Only skip if we have no meaningful data at all
        if (
          !flightData.airline &&
          !flightData.flight_number &&
          !flightData.departure_airport &&
          !flightData.arrival_airport
        ) {
          continue;
        }

        const flight: Flight = {
          id: uuidv4(),
          airline: flightData.airline || 'Unknown Airline',
          flight_number: flightData.flight_number || 'UNKNOWN',
          departure_airport: flightData.departure_airport || 'UNK',
          departure_gate: flightData.departure_gate,
          departure_terminal: flightData.departure_terminal,
          arrival_airport: flightData.arrival_airport || 'UNK',
          arrival_gate: flightData.arrival_gate,
          arrival_terminal: flightData.arrival_terminal,
          departure_time: flightData.departure_time || new Date().toISOString(),
          arrival_time: flightData.arrival_time || new Date().toISOString(),
          seat: flightData.seat,
          confirmation_number: flightData.confirmation_number,
          ticket_number: flightData.ticket_number,
          status: flightData.status || 'Unknown',
          passenger_name: flightData.passenger_name || 'Unknown Passenger',
          class: flightData.class || 'Economy',
          check_in_url: flightData.check_in_url,
          manage_booking_url: flightData.manage_booking_url,
          boarding_pass_url: flightData.boarding_pass_url,
          email_id: `email-${index}`,
          extracted_at: new Date().toISOString(),
          confidence_score:
            result.confidence === 'high'
              ? 0.95
              : result.confidence === 'medium'
              ? 0.75
              : 0.5,
        };

        extractedFlights.push(flight);
      }

      return {
        email_id: `email-${index}`,
        flights: extractedFlights,
        success: extractedFlights.length > 0,
        error:
          extractedFlights.length === 0
            ? 'No valid flight data could be extracted'
            : undefined,
      };
    } catch (error) {
      return {
        email_id: `email-${index}`,
        flights: [],
        success: false,
        error: error instanceof Error ? error.message : 'Extraction failed',
      };
    }
  }
}
