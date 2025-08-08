'use client';

import {
  AlertCircle,
  Calendar,
  Download,
  Loader2,
  Plane,
  RefreshCw,
  Search,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';

import { CalendarService } from '@/lib/api/calendarService';
import { FlightDataService } from '@/lib/api/flightDataService';
import { flightDB } from '@/lib/db/flightDB';
import { ExtractionProgress, Flight } from '@/lib/types/flight';

import { EmailUploader } from '@/components/flights/EmailUploader';
import { FlightCard } from '@/components/flights/FlightCard';

import defaultEmailData from '../../../worktrial.json';

export default function FlightsPage() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [filteredFlights, setFilteredFlights] = useState<Flight[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState<ExtractionProgress>({
    total: 0,
    processed: 0,
    extracted: 0,
    failed: 0,
  });
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [emailData, setEmailData] = useState<any[]>(defaultEmailData);

  const [searchQuery, setSearchQuery] = useState('');
  const [isEnrichingAll, setIsEnrichingAll] = useState(false);

  useEffect(() => {
    loadFlights();
  }, []);

  useEffect(() => {
    filterFlights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flights, searchQuery]);

  const loadFlights = async () => {
    try {
      const storedFlights = await flightDB.getAllFlights();
      setFlights(storedFlights);
      if (storedFlights.length > 0) {
        setShowApiKeyInput(false);
      }
    } catch (error) {
      // Error loading flights
    }
  };

  const filterFlights = () => {
    if (!searchQuery) {
      setFilteredFlights(flights);
      return;
    }

    const filtered = flights.filter(
      (flight) =>
        flight.airline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        flight.flight_number
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        flight.departure_airport
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        flight.arrival_airport
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        flight.passenger_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredFlights(filtered);
  };

  const extractFlightsFromEmails = async () => {
    if (!apiKey && showApiKeyInput) {
      setError('Please enter your Anthropic API key');
      return;
    }

    setIsExtracting(true);
    setError(null);

    setProgress({
      total: emailData.length,
      processed: 0,
      extracted: 0,
      failed: 0,
    });

    const extractedFlights: Flight[] = [];

    try {
      for (let i = 0; i < emailData.length; i++) {
        const emailItem = emailData[i];

        try {
          const response = await fetch('/api/extract-flights', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              emailData: emailItem,
              emailIndex: i,
              apiKey,
            }),
          });

          const result = await response.json();

          if (result.success && result.flights && result.flights.length > 0) {
            for (const flight of result.flights) {
              await flightDB.saveFlight(flight);
              extractedFlights.push(flight);
            }

            const emailRecord = {
              id: result.email_id || `email-${i}`,
              subject: emailItem.subject || `Email ${i}`,
              from: emailItem.from || 'Unknown',
              to: emailItem.to || 'Unknown',
              date: emailItem.date || new Date().toISOString(),
              body: '',
              html: '',
              flight_refs: result.flights.map((f: Flight) => f.id),
            };
            await flightDB.saveEmail(emailRecord);

            setProgress((prev) => ({
              ...prev,
              processed: i + 1,
              extracted: prev.extracted + 1,
            }));
          } else {
            setProgress((prev) => ({
              ...prev,
              processed: i + 1,
              failed: prev.failed + 1,
            }));
          }
        } catch (error) {
          setProgress((prev) => ({
            ...prev,
            processed: i + 1,
            failed: prev.failed + 1,
          }));
        }

        if (extractedFlights.length > 0) {
          setFlights([...extractedFlights]);
        }

        if (i < emailData.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      setShowApiKeyInput(false);
    } catch (error) {
      setError(
        'Failed to extract flights. Please check your API key and try again.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const clearData = async () => {
    if (confirm('Clear all data?')) {
      await flightDB.clearAll();
      setFlights([]);
      setFilteredFlights([]);
      setProgress({
        total: 0,
        processed: 0,
        extracted: 0,
        failed: 0,
      });
      setShowApiKeyInput(true);
    }
  };

  const exportToCSV = () => {
    const csv = [
      [
        'Airline',
        'Flight',
        'From',
        'To',
        'Departure',
        'Arrival',
        'Status',
        'Passenger',
      ],
      ...filteredFlights.map((f) => [
        f.airline,
        f.flight_number,
        f.departure_airport,
        f.arrival_airport,
        new Date(f.departure_time).toLocaleString(),
        new Date(f.arrival_time).toLocaleString(),
        f.status,
        f.passenger_name,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flights.csv';
    a.click();
  };

  const exportToCalendar = () => {
    CalendarService.downloadICSFile(
      filteredFlights,
      `flights_${new Date().toISOString().split('T')[0]}.ics`
    );
  };

  const enrichAllFlights = async () => {
    setIsEnrichingAll(true);
    const flightService = new FlightDataService();

    try {
      const enrichedFlights = await Promise.all(
        flights.map(async (flight) => {
          try {
            const enriched = await flightService.enrichFlightData(flight);
            await flightDB.saveFlight(enriched);
            return enriched;
          } catch (error) {
            console.error(
              `Failed to enrich flight ${flight.flight_number}:`,
              error
            );
            return flight;
          }
        })
      );

      setFlights(enrichedFlights);
    } catch (error) {
      console.error('Failed to enrich flights:', error);
    } finally {
      setIsEnrichingAll(false);
    }
  };

  const handleFlightUpdate = async (updatedFlight: Flight) => {
    await flightDB.saveFlight(updatedFlight);
    setFlights((prev) =>
      prev.map((f) => (f.id === updatedFlight.id ? updatedFlight : f))
    );
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <header className='bg-white border-b border-gray-200'>
        <div className='max-w-6xl mx-auto px-4 py-4'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <Plane className='w-5 h-5 text-gray-700' />
              <h1 className='text-xl font-semibold text-gray-900'>
                Flight Manager
              </h1>
            </div>
            {flights.length > 0 && (
              <div className='flex items-center gap-2'>
                <button
                  onClick={enrichAllFlights}
                  disabled={isEnrichingAll}
                  className='px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1.5 disabled:opacity-50'
                  title='Update all flights with latest data'
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      isEnrichingAll ? 'animate-spin' : ''
                    }`}
                  />
                  Update
                </button>
                <button
                  onClick={exportToCalendar}
                  className='px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1.5'
                  title='Export all flights to calendar'
                >
                  <Calendar className='w-3.5 h-3.5' />
                  Calendar
                </button>
                <button
                  onClick={exportToCSV}
                  className='px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1.5'
                >
                  <Download className='w-3.5 h-3.5' />
                  CSV
                </button>
                <button
                  onClick={clearData}
                  className='px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded'
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className='max-w-6xl mx-auto px-4 py-6'>
        {showApiKeyInput && flights.length === 0 && (
          <div className='bg-white rounded-lg border border-gray-200 p-6 mb-6'>
            <div className='space-y-6'>
              <div>
                <h2 className='text-sm font-medium text-gray-700 mb-3'>
                  Email Data
                </h2>
                <EmailUploader
                  onEmailsLoaded={(emails) => {
                    setEmailData(emails);
                  }}
                  disabled={isExtracting}
                />
                <button
                  onClick={() => {
                    setEmailData(defaultEmailData);
                  }}
                  className='mt-2 text-sm text-gray-600 hover:text-gray-900'
                >
                  Use sample data ({defaultEmailData.length} emails)
                </button>
              </div>

              <div>
                <h2 className='text-sm font-medium text-gray-700 mb-3'>
                  API Key
                </h2>
                <div className='flex gap-2'>
                  <input
                    type='password'
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder='sk-ant-api...'
                    className='flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-400'
                    disabled={isExtracting}
                  />
                  <button
                    onClick={extractFlightsFromEmails}
                    disabled={isExtracting || !apiKey || emailData.length === 0}
                    className='px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed'
                  >
                    {isExtracting ? (
                      <span className='flex items-center gap-2'>
                        <Loader2 className='w-3.5 h-3.5 animate-spin' />
                        Processing
                      </span>
                    ) : (
                      'Extract'
                    )}
                  </button>
                </div>
                {error && (
                  <div className='mt-3 text-sm text-red-600 flex items-start gap-1.5'>
                    <AlertCircle className='w-3.5 h-3.5 mt-0.5' />
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {isExtracting && (
          <div className='bg-white rounded-lg border border-gray-200 p-6 mb-6'>
            <div className='space-y-4'>
              <div>
                <div className='flex justify-between text-sm text-gray-600 mb-2'>
                  <span>Processing emails</span>
                  <span>
                    {progress.processed} / {progress.total}
                  </span>
                </div>
                <div className='w-full bg-gray-100 rounded h-2'>
                  <div
                    className='bg-gray-900 h-2 rounded transition-all duration-300'
                    style={{
                      width: `${(progress.processed / progress.total) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <div className='flex justify-between text-sm'>
                <span className='text-gray-600'>
                  Found:{' '}
                  <span className='font-medium text-gray-900'>
                    {progress.extracted}
                  </span>
                </span>
                <span className='text-gray-600'>
                  No flights:{' '}
                  <span className='font-medium text-gray-900'>
                    {progress.failed}
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}

        {flights.length > 0 && (
          <>
            <div className='mb-6'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
                <input
                  type='text'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Search flights...'
                  className='w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-gray-400'
                />
              </div>
            </div>

            <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
              {filteredFlights.map((flight) => (
                <FlightCard
                  key={flight.id}
                  flight={flight}
                  onFlightUpdate={handleFlightUpdate}
                />
              ))}
            </div>

            {filteredFlights.length === 0 && searchQuery && (
              <div className='text-center py-8 text-sm text-gray-500'>
                No flights match your search
              </div>
            )}
          </>
        )}

        {flights.length === 0 && !isExtracting && !showApiKeyInput && (
          <div className='text-center py-12'>
            <Plane className='w-8 h-8 text-gray-400 mx-auto mb-3' />
            <p className='text-sm text-gray-600 mb-4'>No flights yet</p>
            <button
              onClick={() => setShowApiKeyInput(true)}
              className='px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded hover:bg-gray-800'
            >
              Get Started
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
