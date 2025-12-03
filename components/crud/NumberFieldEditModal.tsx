'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FieldEditModal } from './FieldEditModal'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const numberFieldSchema = z.object({
  value: z.number().min(0, 'Value must be positive'),
})

export interface NumberFieldEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  label: string
  value: number
  onSave: (value: number) => Promise<void> | void
  step?: number
  min?: number
  max?: number
  placeholder?: string
  isLoading?: boolean
}

export function NumberFieldEditModal({
  open,
  onOpenChange,
  title,
  description,
  label,
  value,
  onSave,
  step = 0.01,
  min = 0,
  max,
  placeholder,
  isLoading = false,
}: NumberFieldEditModalProps) {
  const form = useForm<{ value: number }>({
    resolver: zodResolver(numberFieldSchema),
    defaultValues: {
      value: value || 0,
    },
  })

  React.useEffect(() => {
    form.reset({ value: value || 0 })
  }, [value, form])

  const handleSave = async () => {
    const isValid = await form.trigger()
    if (!isValid) return

    const formValue = form.getValues().value
    await onSave(formValue)
  }

  return (
    <FieldEditModal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      onSave={handleSave}
      isLoading={isLoading}
    >
      <Form {...form}>
        <form className="space-y-4">
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step={step}
                    min={min}
                    max={max}
                    placeholder={placeholder}
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FieldEditModal>
  )
}

