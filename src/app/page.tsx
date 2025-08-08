'use client';

import { Plane } from 'lucide-react';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className='min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50'>
      <div className='flex flex-col items-center justify-center min-h-screen p-8'>
        <div className='text-center'>
          <div className='flex justify-center mb-6'>
            <Plane className='w-20 h-20 text-blue-600' />
          </div>

          <h1 className='text-5xl font-bold text-gray-900 mb-4'>
            Flight Extraction System
          </h1>

          <p className='text-xl text-gray-600 mb-8 max-w-2xl mx-auto'>
            AI-powered flight information extraction from emails. Upload any
            JSON file with email data and watch the magic happen.
          </p>

          <div className='flex flex-col sm:flex-row gap-4 justify-center'>
            <Link
              href='/flights'
              className='inline-flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg'
            >
              <Plane className='w-5 h-5' />
              Launch Flight Manager
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
