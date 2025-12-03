'use client'

import * as React from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface EditableServiceFieldProps {
  label?: string
  value: React.ReactNode
  onEdit?: () => void
  editable?: boolean
  className?: string
  valueClassName?: string
}

export function EditableServiceField({
  label,
  value,
  onEdit,
  editable = false,
  className,
  valueClassName,
}: EditableServiceFieldProps) {
  if (!editable || !onEdit) {
    return (
      <div className={cn('space-y-1', className)}>
        {label && <div className="text-sm font-medium text-muted-foreground">{label}</div>}
        <div className={valueClassName}>{value}</div>
      </div>
    )
  }

  return (
    <div className={cn('group relative', className)}>
      <div className="space-y-1">
        {label && <div className="text-sm font-medium text-muted-foreground">{label}</div>}
        <div className={cn('flex items-center gap-2', valueClassName)}>
          <div className="flex-1">{value}</div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={onEdit}
            aria-label={`Edit ${label || 'field'}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

