'use client'

import * as React from 'react'
import { Search, X, Filter } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface FilterOption {
  label: string
  value: string
  type?: 'text' | 'select' | 'date' | 'number'
  options?: Array<{ label: string; value: string }>
}

export interface SearchBarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  onSearchSubmit?: (value: string) => void
  placeholder?: string
  filters?: FilterOption[]
  activeFilters?: Record<string, any>
  onFilterChange?: (filters: Record<string, any>) => void
  onClearFilters?: () => void
  className?: string
}

export function SearchBar({
  searchValue,
  onSearchChange,
  onSearchSubmit,
  placeholder = 'Search...',
  filters = [],
  activeFilters = {},
  onFilterChange,
  onClearFilters,
  className,
}: SearchBarProps) {
  const [localFilters, setLocalFilters] = React.useState<Record<string, any>>(activeFilters)
  const [isFilterOpen, setIsFilterOpen] = React.useState(false)

  const hasActiveFilters = Object.keys(activeFilters).length > 0

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...localFilters }
    if (value === '' || value === null || value === undefined) {
      delete newFilters[key]
    } else {
      newFilters[key] = value
    }
    setLocalFilters(newFilters)
    if (onFilterChange) {
      onFilterChange(newFilters)
    }
  }

  const handleClearFilters = () => {
    setLocalFilters({})
    if (onFilterChange) {
      onFilterChange({})
    }
    if (onClearFilters) {
      onClearFilters()
    }
  }

  const getFilterChipLabel = (key: string, value: any): string => {
    const filter = filters.find(f => f.value === key)
    if (!filter) return `${key}: ${value}`
    
    if (filter.type === 'select' && filter.options) {
      const option = filter.options.find(o => o.value === value)
      return option ? `${filter.label}: ${option.label}` : `${filter.label}: ${value}`
    }
    
    return `${filter.label}: ${value}`
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onSearchSubmit) {
                onSearchSubmit(searchValue)
              }
            }}
            className="pl-8"
          />
          {searchValue && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1 h-7 w-7"
              onClick={() => onSearchChange('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        {filters.length > 0 && (
          <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-10">
                <Filter className="mr-2 h-4 w-4" />
                Filters
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-2">
                    {Object.keys(activeFilters).length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Filters</h4>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearFilters}
                      className="h-8 text-xs"
                    >
                      Clear all
                    </Button>
                  )}
                </div>
                <div className="space-y-3">
                  {filters.map((filter) => (
                    <div key={filter.value} className="space-y-2">
                      <label className="text-sm font-medium">{filter.label}</label>
                      {filter.type === 'select' && filter.options ? (
                        <select
                          value={localFilters[filter.value] || ''}
                          onChange={(e) => handleFilterChange(filter.value, e.target.value)}
                          className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                        >
                          <option value="">All</option>
                          {filter.options.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : filter.type === 'number' ? (
                        <Input
                          type="number"
                          placeholder={filter.label}
                          value={localFilters[filter.value] || ''}
                          onChange={(e) => handleFilterChange(filter.value, e.target.value ? Number(e.target.value) : '')}
                        />
                      ) : filter.type === 'date' ? (
                        <Input
                          type="date"
                          value={localFilters[filter.value] || ''}
                          onChange={(e) => handleFilterChange(filter.value, e.target.value)}
                        />
                      ) : (
                        <Input
                          placeholder={filter.label}
                          value={localFilters[filter.value] || ''}
                          onChange={(e) => handleFilterChange(filter.value, e.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(activeFilters).map(([key, value]) => (
            <Badge
              key={key}
              variant="secondary"
              className="flex items-center space-x-1"
            >
              <span>{getFilterChipLabel(key, value)}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 hover:bg-transparent"
                onClick={() => handleFilterChange(key, '')}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

