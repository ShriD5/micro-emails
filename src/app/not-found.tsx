import { Plane } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-8'>
      <div className='text-center'>
        <Plane className='w-16 h-16 text-gray-400 mx-auto mb-4' />
        <h1 className='text-4xl font-bold text-gray-900 mb-2'>404</h1>
        <p className='text-xl text-gray-600 mb-6'>Page not found</p>
        <Link
          href='/'
          className='inline-flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
