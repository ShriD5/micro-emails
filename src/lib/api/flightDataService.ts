import { Flight } from '@/lib/types/flight';

interface GoFlightLabsFlightData {
  DATE: string;
  FROM: string;
  TO: string;
  AIRCRAFT: string;
  'FLIGHT TIME': string;
  STD: string;
  ATD: string;
  STA: string;
  STATUS: string;
  FLIGHT?: string;
  AIRLINE?: string;
  TERMINAL?: string;
  GATE?: string;
}

/**
 * GoFlightLabs API response wrapper
 */
interface GoFlightLabsResponse {
  success: boolean;
  data: GoFlightLabsFlightData[];
  error?: {
    code: string;
    message: string;
  };
}

/**
 * Configuration constants
 */
const CONFIG = {
  BASE_URL: 'https://app.goflightlabs.com',
} as const;

/**
 * Flight status mapping from API to internal status
 */
const STATUS_MAP: Record<string, Flight['status']> = {
  Scheduled: 'Scheduled',
  Delayed: 'Delayed',
  Cancelled: 'Cancelled',
  Boarding: 'Scheduled',
  Departed: 'Scheduled',
  Arrived: 'Scheduled',
  'On Time': 'Scheduled',
};

export class FlightDataService {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.NEXT_PUBLIC_FLIGHT_API_KEY || '';
    this.baseUrl = CONFIG.BASE_URL;

    if (!this.apiKey) {
      console.warn('[FlightDataService] No API key configured');
    }
  }

  async enrichFlightData(flight: Flight): Promise<Flight> {
    if (!flight.flight_number) {
      console.warn(
        '[FlightDataService] No flight number provided for enrichment'
      );
      return flight;
    }

    try {
      const flightData = await this.fetchFlightData(
        flight.flight_number,
        flight.departure_time
      );

      if (!flightData) {
        return flight;
      }

      return this.mergeFlightData(flight, flightData);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[FlightDataService] Enrichment failed:', error);
      }
      return flight;
    }
  }

  private async fetchFlightData(
    flightNumber: string,
    date: string
  ): Promise<GoFlightLabsFlightData | null> {
    if (!this.apiKey) {
      console.warn(
        '[FlightDataService] API key required for flight data enrichment'
      );
      return null;
    }

    try {
      const params = new URLSearchParams({
        access_key: this.apiKey,
        flight_number: flightNumber.toUpperCase(),
      });

      const url = `${this.baseUrl}/flight?${params.toString()}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `GoFlightLabs API error: ${response.status} ${response.statusText}`
        );
      }

      const data: GoFlightLabsResponse = await response.json();

      if (!data.success) {
        if (data.error) {
          throw new Error(
            `API Error ${data.error.code}: ${data.error.message}`
          );
        }
        return null;
      }

      if (!data.data || data.data.length === 0) {
        if (process.env.NODE_ENV === 'development') {
          console.info(
            `[FlightDataService] No data found for flight ${flightNumber}`
          );
        }
        return null;
      }

      return data.data[0];
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[FlightDataService] API request failed:', error);
      }
      return null;
    }
  }

  private mergeFlightData(
    flight: Flight,
    apiData: GoFlightLabsFlightData
  ): Flight {
    const departureTime = this.parseDateTime(
      apiData.DATE,
      apiData.ATD !== '—' ? apiData.ATD : apiData.STD,
      flight.departure_time
    );

    const arrivalTime = this.parseDateTime(
      apiData.DATE,
      apiData.STA,
      flight.arrival_time
    );

    const duration = this.calculateDuration(departureTime, arrivalTime);

    return {
      ...flight,
      airline: apiData.AIRLINE || flight.airline,
      flight_number: apiData.FLIGHT || flight.flight_number,
      departure_airport:
        this.extractAirportCode(apiData.FROM) || flight.departure_airport,
      departure_gate: apiData.GATE || flight.departure_gate,
      departure_terminal: apiData.TERMINAL || flight.departure_terminal,
      arrival_airport:
        this.extractAirportCode(apiData.TO) || flight.arrival_airport,
      arrival_gate: flight.arrival_gate,
      arrival_terminal: flight.arrival_terminal,
      status: STATUS_MAP[apiData.STATUS] || flight.status || 'Unknown',
      departure_time: departureTime,
      arrival_time: arrivalTime,
      enriched_at: new Date().toISOString(),
      enrichment_source: 'goflightlabs',
      aircraft: apiData.AIRCRAFT
        ? {
            model: apiData.AIRCRAFT,
            registration: flight.aircraft?.registration,
          }
        : flight.aircraft,
      duration: duration > 0 ? duration : flight.duration,
    };
  }

  /**
   * Extracts airport code from "City (CODE)" format
   * @param airportStr - Airport string in format "Barcelona (BCN)"
   * @returns Airport code (e.g., "BCN") or original string if no match
   */
  private extractAirportCode(airportStr: string): string {
    const match = airportStr.match(/\(([^)]+)\)/);
    return match ? match[1] : airportStr;
  }

  /**

   * @param date - Date string (e.g., "20 Mar 2024")
   * @param time - Time string (e.g., "15:45")
   * @param fallback - Fallback ISO string if parsing fails
   * @returns ISO date string
   */
  private parseDateTime(date: string, time: string, fallback: string): string {
    if (!time || time === '—') {
      return fallback;
    }

    try {
      const parsedDate = new Date(`${date} ${time}`);
      if (isNaN(parsedDate.getTime())) {
        return fallback;
      }
      return parsedDate.toISOString();
    } catch {
      return fallback;
    }
  }

  private calculateDuration(
    departureTime: string,
    arrivalTime: string
  ): number {
    try {
      const departure = new Date(departureTime);
      const arrival = new Date(arrivalTime);
      const durationMs = arrival.getTime() - departure.getTime();
      return Math.max(0, Math.floor(durationMs / (1000 * 60)));
    } catch {
      return 0;
    }
  }
}
