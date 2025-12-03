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

export { ServiceForm } from './ServiceForm'
export type { ServiceFormProps, ServiceFormData } from './ServiceForm'

export { ServiceTable } from './ServiceTable'
export type { ServiceTableProps } from './ServiceTable'

export { LocationForm } from './LocationForm'
export type { LocationFormProps, LocationFormData } from './LocationForm'

export { FieldEditModal } from './FieldEditModal'
export type { FieldEditModalProps } from './FieldEditModal'

export { TextFieldEditModal } from './TextFieldEditModal'
export type { TextFieldEditModalProps } from './TextFieldEditModal'

export { NumberFieldEditModal } from './NumberFieldEditModal'
export type { NumberFieldEditModalProps } from './NumberFieldEditModal'

export { LocationPicker } from './LocationPicker'
export type { LocationPickerProps } from './LocationPicker'

export { SearchBar } from './SearchBar'
export type { SearchBarProps, FilterOption } from './SearchBar'

export { Pagination } from './Pagination'
export type { PaginationProps } from './Pagination'

export { UserDetailView } from './UserDetailView'
export type { UserDetailViewProps } from './UserDetailView'

export { ServiceDetailView } from './ServiceDetailView'
export type { ServiceDetailViewProps } from './ServiceDetailView'

export { ServiceCardWithActions } from './ServiceCardWithActions'
export type { ServiceCardWithActionsProps } from './ServiceCardWithActions'

