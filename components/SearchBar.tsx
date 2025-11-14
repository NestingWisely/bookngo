'use client'

import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type SearchConfig, type SearchField } from '@/types'
import { cn } from '@/lib/utils'
import { useState } from 'react'

interface SearchBarProps {
  config?: SearchConfig
  className?: string
  mobileClassName?: string
  variant?: 'standalone' | 'inline'
}

export function SearchBar({ 
  config, 
  className, 
  mobileClassName,
  variant = 'standalone' 
}: SearchBarProps) {
  const [searchValues, setSearchValues] = useState<Record<string, string>>({})

  if (!config?.showSearch) {
    return null
  }

  const handleSearch = () => {
    if (config.onSearch) {
      config.onSearch(searchValues)
    }
  }

  const defaultFields: SearchField[] = config.searchFields || [
    { label: 'Where', placeholder: 'Search destinations', type: 'text' },
    { label: 'When', placeholder: 'Add dates', type: 'date' },
    { label: 'Type of service', placeholder: 'Add service', type: 'select' },
  ]

  // Inline variant (for Header integration)
  if (variant === 'inline') {
    return (
      <>
        {/* Search Fields */}
        <div className="flex-1 flex items-center px-6 gap-4">
          {defaultFields.map((field, index) => (
            <div key={index} className="flex items-center gap-4">
              {index > 0 && <div className="h-6 w-px bg-border flex-shrink-0" />}
              <div
                className={cn(
                  field.type === 'text' && 'flex-1 min-w-0',
                  field.type !== 'text' && 'flex-shrink-0 min-w-[100px]'
                )}
              >
                <div className="text-xs font-semibold text-foreground mb-0.5">
                  {field.label}
                </div>
                {field.type === 'text' ? (
                  <input
                    type="text"
                    placeholder={field.placeholder}
                    value={searchValues[field.label] || ''}
                    onChange={(e) =>
                      setSearchValues({ ...searchValues, [field.label]: e.target.value })
                    }
                    className="w-full text-sm text-muted-foreground placeholder-muted-foreground outline-none border-0 bg-transparent truncate"
                  />
                ) : (
                  <div className="text-sm text-muted-foreground truncate">
                    {field.placeholder}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Search Button */}
        <Button
          onClick={handleSearch}
          className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground h-10 w-10 p-0 m-2 flex-shrink-0"
        >
          <Search className="h-4 w-4" />
        </Button>
      </>
    )
  }

  // Standalone variant (default)
  return (
    <>
      {/* Desktop Search Bar */}
      <div className={cn('hidden lg:flex flex-1 max-w-[850px] mx-8', className)}>
        <div className="flex-1 border border-border rounded-full shadow-sm hover:shadow-md transition-shadow overflow-hidden bg-background">
          <div className="flex items-center h-14">
            <div className="flex-1 flex items-center px-6 gap-4">
              {defaultFields.map((field, index) => (
                <div key={index} className="flex items-center gap-4">
                  {index > 0 && <div className="h-6 w-px bg-border flex-shrink-0" />}
                  <div
                    className={cn(
                      field.type === 'text' && 'flex-1 min-w-0',
                      field.type !== 'text' && 'flex-shrink-0 min-w-[100px]'
                    )}
                  >
                    <div className="text-xs font-semibold text-foreground mb-0.5">
                      {field.label}
                    </div>
                    {field.type === 'text' ? (
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={searchValues[field.label] || ''}
                        onChange={(e) =>
                          setSearchValues({ ...searchValues, [field.label]: e.target.value })
                        }
                        className="w-full text-sm text-muted-foreground placeholder-muted-foreground outline-none border-0 bg-transparent truncate"
                      />
                    ) : (
                      <div className="text-sm text-muted-foreground truncate">
                        {field.placeholder}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Button
              onClick={handleSearch}
              className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground h-10 w-10 p-0 m-2 flex-shrink-0"
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Search Toggle */}
      <div className={cn('lg:hidden flex-1 flex justify-center', mobileClassName)}>
        <Button
          variant="ghost"
          className="flex items-center space-x-2 rounded-full border border-border px-4 py-2 hover:shadow-md transition-shadow max-w-[300px] w-full justify-start bg-background"
        >
          <Search className="h-4 w-4 text-primary" />
          <div className="flex flex-col items-start flex-1 min-w-0">
            <div className="text-xs font-semibold text-foreground">Where to?</div>
            <div className="text-xs text-muted-foreground truncate w-full">
              {config.mobilePlaceholder || 'Anywhere · Any week · Add guests'}
            </div>
          </div>
        </Button>
      </div>
    </>
  )
}
