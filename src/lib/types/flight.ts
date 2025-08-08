// TypeScript interfaces for Flight and Email objects

export interface Flight {
  id: string; // Unique identifier
  airline: string;
  flight_number: string;
  departure_airport: string;
  departure_gate?: string;
  departure_terminal?: string;
  arrival_airport: string;
  arrival_gate?: string;
  arrival_terminal?: string;
  departure_time: string; // ISO 8601 format
  arrival_time: string; // ISO 8601 format
  seat?: string;
  confirmation_number?: string;
  ticket_number?: string;
  status: 'Scheduled' | 'Delayed' | 'Cancelled' | 'Unknown';
  passenger_name: string;
  class: 'Economy' | 'Business' | 'First' | 'Premium Economy';
  check_in_url?: string;
  manage_booking_url?: string;
  boarding_pass_url?: string;
  email_id: string; // Reference to source email
  extracted_at: string; // Timestamp of extraction
  confidence_score?: number; // 0-1 confidence in extraction

  // API Enrichment fields
  enriched_at?: string;
  enrichment_source?: string;
  aircraft?: {
    model?: string;
    registration?: string;
  };
  distance?: number; // miles
  duration?: number; // minutes
}

export interface Email {
  id: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  body: string;
  html?: string;
  flight_refs?: string[]; // References to extracted flights
}

export interface ExtractionResult {
  email_id: string;
  flights: Flight[];
  success: boolean;
  error?: string;
}

export interface ExtractionProgress {
  total: number;
  processed: number;
  extracted: number;
  failed: number;
}
