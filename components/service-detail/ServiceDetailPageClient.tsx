'use client'

import { useState, createContext, useContext } from 'react'
import { type ServicePackage } from '@/types'

interface SelectedPackageContextType {
  selectedPackage: ServicePackage | null
  setSelectedPackage: (pkg: ServicePackage | null) => void
}

const SelectedPackageContext = createContext<SelectedPackageContextType | undefined>(undefined)

export function useSelectedPackage() {
  const context = useContext(SelectedPackageContext)
  if (!context) {
    throw new Error('useSelectedPackage must be used within SelectedPackageProvider')
  }
  return context
}

interface SelectedPackageProviderProps {
  children: React.ReactNode
}

export function SelectedPackageProvider({ children }: SelectedPackageProviderProps) {
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)

  return (
    <SelectedPackageContext.Provider value={{ selectedPackage, setSelectedPackage }}>
      {children}
    </SelectedPackageContext.Provider>
  )
}

