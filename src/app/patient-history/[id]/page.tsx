'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAppStore } from '@/store/app-store'

export default function PatientHistoryDetailsRoute() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const isAuthenticated = useAppStore((state) => state.isAuthenticated)
  const navigate = useAppStore((state) => state.navigate)
  const setSelectedPatient = useAppStore((state) => state.setSelectedPatient)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/')
      return
    }
    if (params?.id) {
      setSelectedPatient(params.id)
      navigate('patient-history-details')
      router.push('/')
    }
  }, [isAuthenticated, navigate, params?.id, router, setSelectedPatient])

  return null
}
