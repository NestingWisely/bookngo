'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FieldEditModal } from './FieldEditModal'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const textFieldSchema = z.object({
  value: z.string().min(1, 'This field is required'),
})

const textAreaSchema = z.object({
  value: z.string().optional().nullable(),
})

export interface TextFieldEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  label: string
  value: string
  onSave: (value: string) => Promise<void> | void
  multiline?: boolean
  rows?: number
  placeholder?: string
  isLoading?: boolean
  required?: boolean
}

export function TextFieldEditModal({
  open,
  onOpenChange,
  title,
  description,
  label,
  value,
  onSave,
  multiline = false,
  rows = 3,
  placeholder,
  isLoading = false,
  required = false,
}: TextFieldEditModalProps) {
  const schema = required ? textFieldSchema : textAreaSchema
  type FormData = z.infer<typeof schema>

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      value: value || '',
    },
  })

  React.useEffect(() => {
    form.reset({ value: value || '' })
  }, [value, form])

  const handleSave = async () => {
    const isValid = await form.trigger()
    if (!isValid) return

    const formValue = form.getValues().value
    await onSave(formValue ?? '')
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
                  {multiline ? (
                    <Textarea
                      placeholder={placeholder}
                      rows={rows}
                      {...field}
                      value={field.value ?? ''}
                      disabled={isLoading}
                    />
                  ) : (
                    <Input
                      placeholder={placeholder}
                      {...field}
                      value={field.value ?? ''}
                      disabled={isLoading}
                    />
                  )}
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

