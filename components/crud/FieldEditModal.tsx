'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FieldEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  onSave: () => Promise<void> | void
  onCancel?: () => void
  isLoading?: boolean
  saveText?: string
  cancelText?: string
  className?: string
}

export function FieldEditModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSave,
  onCancel,
  isLoading = false,
  saveText = 'Save',
  cancelText = 'Cancel',
  className,
}: FieldEditModalProps) {
  const handleSave = async () => {
    try {
      await onSave()
      if (!isLoading) {
        onOpenChange(false)
      }
    } catch (error) {
      console.error('Error saving:', error)
    }
  }

  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('sm:max-w-[500px]', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="py-4">{children}</div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button type="button" onClick={handleSave} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              saveText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

