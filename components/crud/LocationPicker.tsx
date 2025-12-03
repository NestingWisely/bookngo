'use client'

import * as React from 'react'
import { useState, useCallback, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { MapPin, Check, X, Search, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type LocationInfo } from '@/types'

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
)

// Fix Leaflet marker icons - will be called on mount

const mapContainerStyle = {
  width: '100%',
  height: '400px',
}

const defaultCenter: [number, number] = [39.2904, -76.6122] // Frederick, MD

// Geocoding function using Nominatim (free OpenStreetMap service)
async function geocodeAddress(query: string): Promise<{
  lat: number
  lng: number
  address: string
  city: string
  state: string
  zipCode: string
} | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'bookNgo Location Picker', // Required by Nominatim
        },
      }
    )
    const data = await response.json()
    
    if (data && data.length > 0) {
      const result = data[0]
      const address = result.address || {}
      
      return {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        address: result.display_name.split(',')[0] || result.display_name,
        city: address.city || address.town || address.village || address.municipality || '',
        state: address.state || address.region || '',
        zipCode: address.postcode || '',
      }
    }
    return null
  } catch (error) {
    console.error('Geocoding error:', error)
    return null
  }
}

// Reverse geocoding function
async function reverseGeocode(lat: number, lng: number): Promise<{
  address: string
  city: string
  state: string
  zipCode: string
} | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'bookNgo Location Picker',
        },
      }
    )
    const data = await response.json()
    
    if (data && data.address) {
      const address = data.address
      
      return {
        address: data.display_name.split(',')[0] || data.display_name,
        city: address.city || address.town || address.village || address.municipality || '',
        state: address.state || address.region || '',
        zipCode: address.postcode || '',
      }
    }
    return null
  } catch (error) {
    console.error('Reverse geocoding error:', error)
    return null
  }
}

// Component to handle map clicks
function MapClickHandler({
  onMapClick,
}: {
  onMapClick: (lat: number, lng: number) => void
}) {
  const { useMapEvents } = require('react-leaflet')
  useMapEvents({
    click: (e: any) => {
      onMapClick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

export interface LocationPickerProps {
  locationInfo?: LocationInfo | null
  onLocationSelect: (location: {
    address: string
    city: string
    state: string
    zipCode: string
    lat?: number
    lng?: number
  }) => void
  onCancel?: () => void
  className?: string
}

export function LocationPicker({
  locationInfo,
  onLocationSelect,
  onCancel,
  className,
}: LocationPickerProps) {
  const [searchValue, setSearchValue] = useState('')
  const [selectedLocation, setSelectedLocation] = useState<{
    address: string
    city: string
    state: string
    zipCode: string
    lat?: number
    lng?: number
  } | null>(null)
  const [mapCenter, setMapCenter] = useState<[number, number]>(defaultCenter)
  const [isSearching, setIsSearching] = useState(false)
  const [mapKey, setMapKey] = useState(0) // Force re-render when center changes
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    
    // Fix Leaflet marker icons
    if (typeof window !== 'undefined') {
      import('leaflet').then((L) => {
        delete (L.Icon.Default.prototype as any)._getIconUrl
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        })
      })
    }
  }, [])

  // Initialize with existing location if available
  useEffect(() => {
    if (locationInfo?.address) {
      const fullAddress = [
        locationInfo.address,
        locationInfo.city,
        locationInfo.state,
        locationInfo.zipCode,
      ]
        .filter(Boolean)
        .join(', ')
      setSearchValue(fullAddress)
      setSelectedLocation({
        address: locationInfo.address || '',
        city: locationInfo.city || '',
        state: locationInfo.state || '',
        zipCode: locationInfo.zipCode || '',
      })
      
      // Try to geocode the existing address
      if (locationInfo.address) {
        geocodeAddress(fullAddress).then((result) => {
          if (result) {
            setMapCenter([result.lat, result.lng])
            setMapKey((prev) => prev + 1)
            setSelectedLocation({
              address: result.address,
              city: result.city,
              state: result.state,
              zipCode: result.zipCode,
              lat: result.lat,
              lng: result.lng,
            })
          }
        })
      }
    }
  }, [locationInfo])

  const handleSearch = useCallback(async () => {
    if (!searchValue.trim()) return

    setIsSearching(true)
    try {
      const result = await geocodeAddress(searchValue)
      if (result) {
        setSelectedLocation({
          address: result.address,
          city: result.city,
          state: result.state,
          zipCode: result.zipCode,
          lat: result.lat,
          lng: result.lng,
        })
        setMapCenter([result.lat, result.lng])
        setMapKey((prev) => prev + 1)
      } else {
        // If geocoding fails, still allow manual entry
        setSelectedLocation({
          address: searchValue,
          city: '',
          state: '',
          zipCode: '',
        })
      }
    } catch (error) {
      console.error('Search error:', error)
      // Allow manual entry even if search fails
      setSelectedLocation({
        address: searchValue,
        city: '',
        state: '',
        zipCode: '',
      })
    } finally {
      setIsSearching(false)
    }
  }, [searchValue])

  const handleMapClick = useCallback(async (lat: number, lng: number) => {
    setIsSearching(true)
    try {
      const result = await reverseGeocode(lat, lng)
      if (result) {
        setSelectedLocation({
          ...result,
          lat,
          lng,
        })
        setSearchValue(result.address)
      } else {
        setSelectedLocation({
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          city: '',
          state: '',
          zipCode: '',
          lat,
          lng,
        })
        setSearchValue(`${lat.toFixed(6)}, ${lng.toFixed(6)}`)
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error)
      setSelectedLocation({
        address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        city: '',
        state: '',
        zipCode: '',
        lat,
        lng,
      })
      setSearchValue(`${lat.toFixed(6)}, ${lng.toFixed(6)}`)
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation)
    }
  }

  const handleClear = () => {
    setSearchValue('')
    setSelectedLocation(null)
    setMapCenter(defaultCenter)
    setMapKey((prev) => prev + 1)
  }

  if (!isMounted) {
    return (
      <div className={cn('space-y-4', className)}>
        <div className="border rounded-lg overflow-hidden bg-muted/50" style={mapContainerStyle}>
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="space-y-2">
        <label className="text-sm font-medium">Search Location</label>
        <div className="flex gap-2">
          <Input
            placeholder="Search for an address..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSearch()
              }
            }}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={isSearching || !searchValue.trim()}>
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Enter an address or click on the map to select a location
        </p>
      </div>

      {selectedLocation && (
        <div className="p-4 border rounded-lg bg-muted/50 space-y-2">
          <div className="flex items-start gap-2">
            <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                {selectedLocation.address}
              </p>
              <p className="text-sm text-muted-foreground">
                {[selectedLocation.city, selectedLocation.state, selectedLocation.zipCode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={handleClear}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="border rounded-lg overflow-hidden" style={mapContainerStyle}>
        <MapContainer
          key={mapKey}
          center={mapCenter}
          zoom={selectedLocation ? 15 : 10}
          style={mapContainerStyle}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onMapClick={handleMapClick} />
          {selectedLocation && selectedLocation.lat && selectedLocation.lng && (
            <Marker position={[selectedLocation.lat, selectedLocation.lng]} />
          )}
        </MapContainer>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            <X className="mr-2 h-4 w-4" />
            Cancel
          </Button>
        )}
        <Button onClick={handleConfirm} disabled={!selectedLocation}>
          <Check className="mr-2 h-4 w-4" />
          Confirm Location
        </Button>
      </div>
    </div>
  )
}
