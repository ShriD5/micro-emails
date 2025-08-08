import { DBSchema, IDBPDatabase, openDB } from 'idb';

import { Email, Flight } from '@/lib/types/flight';

interface TravelWidgetDB extends DBSchema {
  flights: {
    key: string;
    value: Flight;
    indexes: {
      'by-email': string;
      'by-departure': string;
      'by-status': string;
    };
  };
  emails: {
    key: string;
    value: Email;
  };
  extraction_logs: {
    key: string;
    value: {
      email_id: string;
      timestamp: string;
      success: boolean;
      error?: string;
    };
  };
}

class FlightDatabase {
  private db: IDBPDatabase<TravelWidgetDB> | null = null;
  private readonly DB_NAME = 'TravelWidgetDB';
  private readonly DB_VERSION = 1;

  async init(): Promise<void> {
    if (this.db) return;

    this.db = await openDB<TravelWidgetDB>(this.DB_NAME, this.DB_VERSION, {
      upgrade(db) {
        // Create flights store
        if (!db.objectStoreNames.contains('flights')) {
          const flightStore = db.createObjectStore('flights', {
            keyPath: 'id',
          });
          flightStore.createIndex('by-email', 'email_id');
          flightStore.createIndex('by-departure', 'departure_time');
          flightStore.createIndex('by-status', 'status');
        }

        // Create emails store
        if (!db.objectStoreNames.contains('emails')) {
          db.createObjectStore('emails', {
            keyPath: 'id',
          });
        }

        // Create extraction logs store
        if (!db.objectStoreNames.contains('extraction_logs')) {
          db.createObjectStore('extraction_logs', {
            keyPath: 'email_id',
          });
        }
      },
    });
  }

  async saveFlight(flight: Flight): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('flights', flight);
  }

  async saveFlights(flights: Flight[]): Promise<void> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction('flights', 'readwrite');
    await Promise.all(flights.map((flight) => tx.store.put(flight)));
    await tx.done;
  }

  async getAllFlights(): Promise<Flight[]> {
    if (!this.db) await this.init();
    return await this.db!.getAll('flights');
  }

  async getFlightsByEmail(emailId: string): Promise<Flight[]> {
    if (!this.db) await this.init();
    return await this.db!.getAllFromIndex('flights', 'by-email', emailId);
  }

  async saveEmail(email: Email): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('emails', email);
  }

  async getEmail(id: string): Promise<Email | undefined> {
    if (!this.db) await this.init();
    return await this.db!.get('emails', id);
  }

  async getAllEmails(): Promise<Email[]> {
    if (!this.db) await this.init();
    return await this.db!.getAll('emails');
  }

  async logExtraction(
    emailId: string,
    success: boolean,
    error?: string
  ): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('extraction_logs', {
      email_id: emailId,
      timestamp: new Date().toISOString(),
      success,
      error,
    });
  }

  async clearAll(): Promise<void> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction(
      ['flights', 'emails', 'extraction_logs'],
      'readwrite'
    );
    await Promise.all([
      tx.objectStore('flights').clear(),
      tx.objectStore('emails').clear(),
      tx.objectStore('extraction_logs').clear(),
    ]);
    await tx.done;
  }

  async checkDuplicateFlight(
    flightNumber: string,
    departureTime: string
  ): Promise<Flight | null> {
    if (!this.db) await this.init();
    const flights = await this.getAllFlights();
    return (
      flights.find(
        (f) =>
          f.flight_number === flightNumber && f.departure_time === departureTime
      ) || null
    );
  }
}

export const flightDB = new FlightDatabase();
