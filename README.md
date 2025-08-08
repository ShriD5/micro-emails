# Flight Manager - AI-Powered Flight Extraction & Management

AI-powered flight information extraction from emails with real-time data enrichment via [GoFlightLabs API](https://goflightlabs.com).

## Quick Start

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Open in browser
http://localhost:3000/flights
```

## Features

- 🤖 **AI Extraction**: Claude 3.5 Sonnet intelligently extracts flights from any email format
- ✈️ **Real-Time Data**: Live flight status, gates, and delays via GoFlightLabs API
- 📅 **Calendar Integration**: Export flights to Google Calendar or download .ics files
- 🔄 **Auto Updates**: Refresh individual or all flights with latest data
- 📧 **Universal Format**: Works with ANY email JSON structure
- 💾 **Local Storage**: IndexedDB for offline access
- 🎨 **Clean UI**: Minimal Notion-style interface with ticket-like flight cards
- ⏰ **Smart Reminders**: Dynamic flight reminders based on departure time
- 📊 **Bulk Operations**: Export all flights to CSV or calendar at once

## How It Works

1. **Upload** any JSON file with email data (or use sample dataset)
2. **Enter** your Anthropic API key
3. **Extract** - AI analyzes emails and finds ALL flights (including round trips)
4. **Enrich** - Automatically fetch real-time data from GoFlightLabs
5. **Manage** - View, search, filter, and export your flights

## API Integration

### GoFlightLabs API (Pre-configured)

- **Purpose**: Real-time flight data by flight number
- **Endpoint**: `https://app.goflightlabs.com/flight`
- **Docs**: [goflightlabs.com](https://goflightlabs.com)

### Anthropic API (Required)

- **Purpose**: AI extraction from emails
- **Get Key**: [console.anthropic.com](https://console.anthropic.com)
- **Model**: Claude 4 Sonnet

## Project Structure

```
src/
├── app/
│   ├── flights/          # Main flight management page
│   └── api/              # API routes
├── components/flights/   # Flight cards and UI components
├── lib/
│   ├── api/             # GoFlightLabs & Calendar services
│   ├── db/              # IndexedDB storage
│   ├── extractor/       # AI extraction logic
│   └── types/           # TypeScript types
└── styles/              # Global styles
```

## Key Features in Detail

### 🔄 Real-Time Updates

- Click refresh on any flight to get latest gate/status
- "Update All" button refreshes entire flight list
- Automatic polling available for subscribed flights

### 📅 Calendar Export

- **Individual**: Add single flight to Google Calendar
- **Bulk**: Download .ics file with all flights
- **Smart Events**: Includes 2-hour pre-flight buffer for check-in
- **Reminders**: 24-hour and 2-hour notifications

### 🎯 Extraction Intelligence

- Handles multiple flights per email
- Extracts from various email formats
- Confidence scoring for accuracy
- Fallback for partial data

## Requirements

- Node.js 18+
- Anthropic API key ([Get one here](https://console.anthropic.com))
- Optional: GoFlightLabs API key for custom limits

## Environment Variables (Optional)

Create `.env.local`:

```env
NEXT_PUBLIC_FLIGHT_API_KEY=your_goflightlabs_key
```

## License

MIT
