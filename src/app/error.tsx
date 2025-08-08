'use client';

import { AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-8'>
      <div className='text-center'>
        <AlertCircle className='w-16 h-16 text-red-500 mx-auto mb-4' />
        <h1 className='text-2xl font-bold text-gray-900 mb-2'>
          Something went wrong!
        </h1>
        <p className='text-gray-600 mb-6'>{error.message}</p>
        <div className='flex gap-4 justify-center'>
          <button
            onClick={reset}
            className='px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
          >
            Try again
          </button>
          <Link
            href='/'
            className='px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors'
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
