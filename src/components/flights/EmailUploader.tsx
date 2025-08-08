'use client';

import { AlertCircle, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';

interface EmailUploaderProps {
  onEmailsLoaded: (emails: any[]) => void;
  disabled?: boolean;
}

export function EmailUploader({
  onEmailsLoaded,
  disabled = false,
}: EmailUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setError(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (Array.isArray(data)) {
        onEmailsLoaded(data);
      } else if (typeof data === 'object' && data.emails) {
        onEmailsLoaded(data.emails);
      } else if (typeof data === 'object' && data.data) {
        onEmailsLoaded(data.data);
      } else {
        onEmailsLoaded([data]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to parse JSON file'
      );
      setFileName(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    const jsonFile = files.find(
      (file) => file.type === 'application/json' || file.name.endsWith('.json')
    );

    if (jsonFile) {
      processFile(jsonFile);
    } else {
      setError('Please upload a JSON file');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div>
      <div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
          ${
            isDragging
              ? 'border-gray-400 bg-gray-50'
              : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type='file'
          accept='.json,application/json'
          onChange={handleFileSelect}
          className='hidden'
          disabled={disabled}
        />

        <div className='flex flex-col items-center'>
          <Upload className='w-8 h-8 text-gray-400 mb-2' />
          {fileName ? (
            <p className='text-sm text-gray-900'>{fileName}</p>
          ) : (
            <>
              <p className='text-sm text-gray-700'>
                Drop JSON file or click to browse
              </p>
              <p className='text-xs text-gray-500 mt-1'>
                Supports any JSON format with email data
              </p>
            </>
          )}
        </div>

        {error && (
          <div className='mt-3 flex items-center justify-center gap-1.5'>
            <AlertCircle className='w-3.5 h-3.5 text-red-600' />
            <p className='text-sm text-red-600'>{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
