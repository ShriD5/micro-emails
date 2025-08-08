import { NextRequest, NextResponse } from 'next/server';

import { AIFlightExtractor } from '@/lib/extractor/aiFlightExtractor';

export async function POST(request: NextRequest) {
  try {
    const { emailData, emailIndex, apiKey } = await request.json();

    if (!emailData) {
      return NextResponse.json(
        { error: 'Email data is required' },
        { status: 400 }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    // Create extractor and process email
    const extractor = new AIFlightExtractor(apiKey);
    const result = await extractor.extractFlightFromRawEmail(
      emailData,
      emailIndex
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('Extraction error:', error);
    return NextResponse.json(
      {
        error: 'Failed to extract flight information',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
