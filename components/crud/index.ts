/**
 * CRUD Components - Enterprise-grade reusable CRUD components
 * 
 * This module exports all CRUD-related components for easy importing.
 * All components are built with Shadcn UI and are fully reusable.
 * 
 * @example
 * ```tsx
 * import { DataTable, UserForm, UserTable } from '@/components/crud'
 * ```
 */

export { DataTable } from './DataTable'
export type { DataTableProps } from './DataTable'

export { DeleteConfirmDialog } from './DeleteConfirmDialog'
export type { DeleteConfirmDialogProps } from './DeleteConfirmDialog'

export { UserForm } from './UserForm'
export type { UserFormProps, UserFormData } from './UserForm'

export { UserTable } from './UserTable'
export type { UserTableProps } from './UserTable'

