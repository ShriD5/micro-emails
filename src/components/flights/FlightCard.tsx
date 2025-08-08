'use client';

import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  Copy,
  Plane,
  RefreshCw,
  User,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';

import { CalendarService } from '@/lib/api/calendarService';
import { FlightDataService } from '@/lib/api/flightDataService';
import { Flight } from '@/lib/types/flight';

interface FlightCardProps {
  flight: Flight;
  onFlightUpdate?: (updatedFlight: Flight) => void;
}

export function FlightCard({
  flight: initialFlight,
  onFlightUpdate,
}: FlightCardProps) {
  const [flight, setFlight] = useState(initialFlight);
  const [copied, setCopied] = useState<string | null>(null);
  const [isEnriching, setIsEnriching] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [reminder, setReminder] = useState<string>('');

  useEffect(() => {
    // Update reminder text
    const updateReminder = () => {
      setReminder(CalendarService.generateFlightReminder(flight));
    };

    updateReminder();
    const interval = setInterval(updateReminder, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [flight]);

  const enrichFlightData = async () => {
    setIsEnriching(true);
    try {
      const flightService = new FlightDataService();
      const enrichedFlight = await flightService.enrichFlightData(flight);
      setFlight(enrichedFlight);
      setLastUpdated(new Date());
      if (onFlightUpdate) {
        onFlightUpdate(enrichedFlight);
      }
    } catch (error) {
      console.error('Failed to enrich flight data:', error);
    } finally {
      setIsEnriching(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(null), 2000);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateDuration = () => {
    const departure = new Date(flight.departure_time);
    const arrival = new Date(flight.arrival_time);
    const diff = arrival.getTime() - departure.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getStatusColor = () => {
    switch (flight.status) {
      case 'Scheduled':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'Delayed':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'Cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = () => {
    switch (flight.status) {
      case 'Scheduled':
        return <CheckCircle className='w-3.5 h-3.5' />;
      case 'Delayed':
        return <AlertCircle className='w-3.5 h-3.5' />;
      case 'Cancelled':
        return <XCircle className='w-3.5 h-3.5' />;
      default:
        return <Plane className='w-3.5 h-3.5' />;
    }
  };

  const addToCalendar = () => {
    CalendarService.addToGoogleCalendar(flight);
  };

  return (
    <div className='bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200'>
      {/* Header */}
      <div className='bg-gray-900 text-white p-4'>
        <div className='flex justify-between items-start'>
          <div>
            <h3 className='text-lg font-semibold'>{flight.airline}</h3>
            <p className='text-gray-300 text-sm'>
              Flight {flight.flight_number}
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <div
              className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor()}`}
            >
              {getStatusIcon()}
              {flight.status}
            </div>
            <button
              onClick={enrichFlightData}
              disabled={isEnriching}
              className='p-1.5 bg-gray-800 hover:bg-gray-700 rounded-full transition-colors disabled:opacity-50'
              title='Refresh flight data'
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-white ${
                  isEnriching ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </div>
        {reminder && (
          <div className='mt-2 text-xs text-gray-300 flex items-center gap-1'>
            <Clock className='w-3 h-3' />
            {reminder}
          </div>
        )}
      </div>

      {/* Flight Route */}
      <div className='p-6'>
        <div className='flex items-center justify-between mb-6'>
          <div className='text-center'>
            <p className='text-3xl font-bold text-gray-900'>
              {flight.departure_airport}
            </p>
            <p className='text-sm text-gray-500 mt-1'>
              {formatTime(flight.departure_time)}
            </p>
            {(flight.departure_terminal || flight.departure_gate) && (
              <p className='text-xs text-gray-400 mt-1'>
                {flight.departure_terminal &&
                  `Terminal ${flight.departure_terminal}`}
                {flight.departure_terminal && flight.departure_gate && ' • '}
                {flight.departure_gate && `Gate ${flight.departure_gate}`}
              </p>
            )}
          </div>

          <div className='flex-1 px-6'>
            <div className='relative'>
              <div className='h-0.5 bg-gray-200 w-full' />
              <div className='absolute inset-0 flex items-center justify-center'>
                <div className='bg-white px-2'>
                  <Plane className='w-5 h-5 text-gray-400 transform rotate-90' />
                </div>
              </div>
            </div>
            <p className='text-xs text-gray-500 text-center mt-2'>
              {calculateDuration()}
            </p>
          </div>

          <div className='text-center'>
            <p className='text-3xl font-bold text-gray-900'>
              {flight.arrival_airport}
            </p>
            <p className='text-sm text-gray-500 mt-1'>
              {formatTime(flight.arrival_time)}
            </p>
            {(flight.arrival_terminal || flight.arrival_gate) && (
              <p className='text-xs text-gray-400 mt-1'>
                {flight.arrival_terminal &&
                  `Terminal ${flight.arrival_terminal}`}
                {flight.arrival_terminal && flight.arrival_gate && ' • '}
                {flight.arrival_gate && `Gate ${flight.arrival_gate}`}
              </p>
            )}
          </div>
        </div>

        {/* Details */}
        <div className='border-t border-gray-100 pt-4 space-y-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 text-gray-600'>
              <Calendar className='w-4 h-4' />
              <span className='text-sm'>
                {formatDate(flight.departure_time)}
              </span>
            </div>
            <button
              onClick={addToCalendar}
              className='text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1'
            >
              <Calendar className='w-3 h-3' />
              Add to Calendar
            </button>
          </div>

          {flight.passenger_name &&
            flight.passenger_name !== 'Unknown Passenger' && (
              <div className='flex items-center gap-2 text-gray-600'>
                <User className='w-4 h-4' />
                <span className='text-sm'>{flight.passenger_name}</span>
              </div>
            )}

          <div className='flex flex-wrap gap-2'>
            {flight.seat && (
              <span className='px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium'>
                Seat {flight.seat}
              </span>
            )}
            {flight.class && flight.class !== 'Economy' && (
              <span className='px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium'>
                {flight.class}
              </span>
            )}
            {flight.confirmation_number && (
              <button
                onClick={() =>
                  copyToClipboard(
                    flight.confirmation_number || '',
                    'confirmation'
                  )
                }
                className='px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium hover:bg-gray-200 flex items-center gap-1 transition-colors'
              >
                <Copy className='w-3 h-3' />
                {copied === 'confirmation'
                  ? 'Copied!'
                  : flight.confirmation_number}
              </button>
            )}
          </div>

          {lastUpdated && (
            <div className='text-xs text-gray-400'>
              Last updated: {lastUpdated.toLocaleTimeString()}
            </div>
          )}

          {(flight.check_in_url || flight.manage_booking_url) && (
            <div className='flex gap-2 pt-2'>
              {flight.check_in_url && (
                <a
                  href={flight.check_in_url}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex-1 text-center px-3 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors'
                >
                  Check In
                </a>
              )}
              {flight.manage_booking_url && (
                <a
                  href={flight.manage_booking_url}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex-1 text-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors'
                >
                  Manage Booking
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
