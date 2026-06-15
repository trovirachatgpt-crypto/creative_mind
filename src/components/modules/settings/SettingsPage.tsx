'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { 
  Building2, 
  Lock, 
  Unlock, 
  Save, 
  Loader2, 
  Globe, 
  ShieldAlert
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export const dynamic = 'force-dynamic'

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isLocked, setIsLocked] = useState(true) // 👈 Controlled administrative lock state
  const [formData, setFormData] = useState({
    centerName: '',
    email: '',
    phone: '',
    address: '',
    gstNumber: '',
  })

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      if (res.ok) {
        const json = await res.json()
        setFormData({
          centerName: json.centerName || 'Creative Mind Child Development Center',
          email: json.email || '',
          phone: json.phone || '',
          address: json.address || '',
          gstNumber: json.gstNumber || '',
        })
      }
    } catch (error) {
      console.error('Failed to load center configurations:', error)
      toast.error('Could not retrieve active settings profile.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        toast.success('Center settings profile successfully modified.')
        setIsLocked(true) // Re-lock after saving successfully
        fetchSettings()
      } else {
        toast.error('Failed to parse settings update transaction.')
      }
    } catch {
      toast.error('Connection dropped while trying to modify properties.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 space-y-4 max-w-4xl mx-auto">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mt-20" />
        <p className="text-center text-sm text-gray-400 font-medium">Streaming center configuration parameters...</p>
      </div>
    )
  }

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-4xl mx-auto min-h-screen bg-gray-50/20">
      
      {/* Top Header Banner Action Zone */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 border-gray-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-600" /> Center Administration
          </h1>
          <p className="text-xs text-gray-500 font-medium tracking-wide">
            System configuration snapshot initialized on: {format(new Date(), 'dd MMM yyyy, hh:mm a')}
          </p>
        </div>

        {/* Security Access Mode Selector Switch Button */}
        <Button
          type="button"
          variant={isLocked ? "outline" : "destructive"}
          onClick={() => setIsLocked(!isLocked)}
          className="h-10 text-xs font-bold px-4 gap-2 transition-all shadow-sm"
        >
          {isLocked ? (
            <>
              <Lock className="h-4 w-4 text-emerald-600" /> Unlock Configuration
            </>
          ) : (
            <>
              <Unlock className="h-4 w-4 animate-bounce" /> Restrict Modifications
            </>
          )}
        </Button>
      </div>

      {/* Security Context Banner Warning Notification if Unlocked */}
      {!isLocked && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 items-start animate-fade-in">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-amber-800">System Open for Modification</p>
            <p className="text-[11px] text-amber-600 font-medium mt-0.5">
              You are currently editing master institution variables. Changes made here will instantly re-stamp layout graphics, invoice billing print structures, and tax parameters globally across all clinics.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleUpdate}>
        <Card className="bg-white border border-gray-200/80 shadow-sm rounded-xl overflow-hidden">
          <CardHeader className="bg-gray-50/60 border-b border-gray-100 p-6">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-base font-bold text-gray-800">Operational Profile Metadata</CardTitle>
                <CardDescription className="text-xs text-gray-400 mt-0.5">Global identification profile for the clinic group system files</CardDescription>
              </div>
              <Badge variant={isLocked ? "secondary" : "default"} className="font-semibold px-2.5 py-0.5 shadow-none tracking-wide text-[10px]">
                {isLocked ? "READ-ONLY VIEW" : "LIVE EDIT MODE"}
              </Badge>
            </div>
          </CardHeader>
          
          <CardContent className="p-6 space-y-5 text-xs font-semibold text-gray-600">
            
            <div className="space-y-1.5">
              <Label className="text-gray-700">Institution Corporate Brand Name *</Label>
              <Input 
                value={formData.centerName}
                onChange={e => setFormData(p => ({ ...p, centerName: e.target.value }))}
                className={`h-11 text-sm font-medium border-gray-200 transition-all ${isLocked ? 'bg-gray-50/80 text-gray-500 cursor-not-allowed select-none border-dashed' : 'bg-white text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-500'}`}
                disabled={isLocked}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-gray-700">Administrative Ledger Email</Label>
                <Input 
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                  className={`h-11 text-sm font-medium border-gray-200 transition-all ${isLocked ? 'bg-gray-50/80 text-gray-500 cursor-not-allowed border-dashed' : 'bg-white text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-500'}`}
                  disabled={isLocked}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-gray-700">Official Support Contact Line</Label>
                <Input 
                  value={formData.phone}
                  onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))}
                  className={`h-11 text-sm font-medium border-gray-200 transition-all ${isLocked ? 'bg-gray-50/80 text-gray-500 cursor-not-allowed border-dashed' : 'bg-white text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-500'}`}
                  disabled={isLocked}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-gray-700">Corporate Registered Facility Address</Label>
              <Input 
                value={formData.address}
                onChange={e => setFormData(p => ({ ...p, address: e.target.value }))}
                className={`h-11 text-sm font-medium border-gray-200 transition-all ${isLocked ? 'bg-gray-50/80 text-gray-500 cursor-not-allowed border-dashed' : 'bg-white text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-500'}`}
                disabled={isLocked}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-gray-700">Taxation Registry Identification (GSTIN)</Label>
              <Input 
                value={formData.gstNumber}
                onChange={e => setFormData(p => ({ ...p, gstNumber: e.target.value }))}
                className={`h-11 text-sm font-semibold border-gray-200 font-mono uppercase tracking-wider transition-all ${isLocked ? 'bg-gray-50/80 text-gray-400 cursor-not-allowed border-dashed' : 'bg-white text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-500'}`}
                disabled={isLocked}
              />
            </div>

          </CardContent>
          
          {/* Action Footer Drawer - Only displays if user opens editing panel mode */}
          {!isLocked && (
            <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex justify-end gap-3 animate-slide-up">
              <Button 
                type="button" 
                variant="outline" 
                className="h-10 text-xs font-semibold px-4 bg-white" 
                onClick={() => { setIsLocked(true); fetchSettings(); }}
              >
                Discard
              </Button>
              <Button 
                type="submit" 
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 h-10 gap-1.5 shadow-sm"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? 'Saving changes...' : 'Commit Settings Profiles'}
              </Button>
            </div>
          )}
        </Card>
      </form>
    </div>
  )
}