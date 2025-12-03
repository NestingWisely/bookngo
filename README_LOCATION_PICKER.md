# Location Picker Setup

The location picker uses **Leaflet** with **OpenStreetMap** - completely free, no API key required!

## Features

- ✅ **100% Free** - No API keys or payment setup needed
- ✅ Address search using Nominatim (OpenStreetMap geocoding)
- ✅ Interactive map display with click-to-select
- ✅ Automatic address component parsing (street, city, state, zip)
- ✅ Reverse geocoding (click on map to get address)
- ✅ Works out of the box - no configuration needed

## How It Works

The location picker uses:
- **Leaflet** - Free, open-source JavaScript library for interactive maps
- **OpenStreetMap** - Free, open-source map tiles
- **Nominatim** - Free geocoding service (address search and reverse geocoding)

## Usage

The location picker is already integrated into the `LocationForm` component. Simply use it in your forms:

```tsx
import { LocationPicker } from '@/components/crud'

<LocationPicker
  locationInfo={locationInfo}
  onLocationSelect={(location) => {
    // Handle location selection
  }}
  onCancel={() => {
    // Handle cancel
  }}
/>
```

## No Setup Required

Unlike Google Maps, this solution requires **zero configuration**:
- No API keys needed
- No payment setup
- No account creation
- Works immediately

## Rate Limits

Nominatim (the geocoding service) has a usage policy:
- Maximum 1 request per second
- Use a proper User-Agent header (already configured)
- For high-volume applications, consider using your own Nominatim instance

The component includes proper rate limiting and error handling.
