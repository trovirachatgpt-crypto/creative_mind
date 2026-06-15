'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { useAppStore, roleLabels, roleGradients, type UserRole, type AuthUser } from '@/store/app-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Eye, EyeOff, LogIn, Loader2, Shield, Star, Sparkles, Mail, Lock } from 'lucide-react'
import { toast } from 'sonner'

// Demo accounts matching the seed data
const demoAccounts: Record<UserRole, { email: string; password: string; name: string }> = {
  super_admin: { email: 'admin@creativemind.com', password: 'admin123', name: 'Dr. Anita Sharma' },
  admin: { email: 'admin1@creativemind.com', password: 'admin123', name: 'Sanjay Verma' },
  receptionist: { email: 'reception1@creativemind.com', password: 'admin123', name: 'Meera Krishnan' },
  therapist_speech: { email: 'speech1@creativemind.com', password: 'admin123', name: 'Dr. Ravi Menon' },
  therapist_ot: { email: 'ot1@creativemind.com', password: 'admin123', name: 'Anjali Nair' },
  therapist_behavioral: { email: 'behavioral1@creativemind.com', password: 'admin123', name: 'Rahul Sharma' },
  therapist_remedial: { email: 'remedial1@creativemind.com', password: 'admin123', name: 'Anjali Deshmukh' },
  psychologist: { email: 'psych1@creativemind.com', password: 'admin123', name: 'Dr. Neha Gupta' },
  parent: { email: 'parent1@creativemind.com', password: 'admin123', name: 'Rajesh Sharma' },
}

export function LoginPage() {
  const { login } = useAppStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim() || !password.trim()) {
      toast.error('Please enter email and password')
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: password.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Invalid email or password')
        setIsLoading(false)
        return
      }

      login(data.user as AuthUser, data.token)
      toast.success(`Welcome back, ${data.user.name}!`)
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDemoQuickLogin = async (role: UserRole) => {
    const account = demoAccounts[role]
    setEmail(account.email)
    setPassword(account.password)
    setIsLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: account.email, password: account.password }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Login failed')
        setIsLoading(false)
        return
      }
      login(data.user as AuthUser, data.token)
      toast.success(`Welcome back, ${data.user.name}!`)
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Hero Branding */}
      <div className="hidden lg:flex lg:w-[55%] brand-gradient-hero relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-[10%] left-[5%] h-64 w-64 rounded-full border border-white/5" />
          <div className="absolute top-[10%] left-[5%] h-48 w-48 rounded-full border border-white/5" />
          <div className="absolute bottom-[15%] right-[5%] h-56 w-56 rounded-full border border-[#D4AF37]/10" />
          <div className="absolute bottom-[15%] right-[5%] h-40 w-40 rounded-full border border-[#D4AF37]/10" />
          <div className="absolute top-[45%] left-[40%] h-32 w-32 rounded-full bg-white/[0.02]" />
          <Star className="absolute top-[15%] right-[20%] h-4 w-4 text-[#D4AF37]/40 rotate-12" />
          <Star className="absolute top-[30%] left-[15%] h-3 w-3 text-[#D4AF37]/30 -rotate-12" />
          <Star className="absolute bottom-[25%] left-[25%] h-5 w-5 text-[#D4AF37]/20 rotate-45" />
          <Sparkles className="absolute top-[60%] right-[15%] h-4 w-4 text-white/10" />
          <Sparkles className="absolute bottom-[40%] right-[30%] h-3 w-3 text-white/10" />
        </div>

        <div className="relative z-10 text-center max-w-lg">
          <div className="mx-auto mb-10">
            <Image
              src="/logo.png"
              alt="Creative Mind Child Development Center"
              width={320}
              height={150}
              className="object-contain drop-shadow-2xl"
              priority
            />
          </div>

          <div className="space-y-4">
            <p className="text-white/70 text-sm leading-relaxed max-w-sm mx-auto">
              Comprehensive ERP system for managing patient registrations, therapy sessions,
              assessments, billing, payroll, and center operations across multiple branches.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-5">
            {[
              { label: 'Patients', value: '210+' },
              { label: 'Branches', value: '2+' },
              { label: 'Sessions', value: '500+' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white/[0.06] backdrop-blur-sm border border-white/10 p-4 hover:bg-white/[0.1] transition-colors">
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-[11px] text-white/50 mt-1 tracking-wide uppercase">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-center gap-3">
            <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#D4AF37]/50" />
            <div className="h-2 w-2 rounded-full bg-[#D4AF37]/40" />
            <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#D4AF37]/50" />
          </div>
        </div>

        <p className="absolute bottom-6 text-white/25 text-xs">
          © 2025 Creative Mind Child Development Center. All rights reserved.
        </p>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 login-pattern bg-gradient-to-br from-background via-background to-[#0080FF]/[0.03]">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Logo */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <Image
              src="/logo.png"
              alt="Creative Mind"
              width={260}
              height={120}
              className="object-contain mb-2"
              priority
            />
          </div>

          {/* Login Card */}
          <Card className="shadow-xl shadow-primary/5 border-border/50 backdrop-blur-sm">
            <CardHeader className="text-center space-y-1 pb-4">
              <div className="mx-auto mb-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/20">
                  <Star className="h-3 w-3 text-[#D4AF37]" />
                  <span className="text-[11px] font-semibold text-[#D4AF37] tracking-wide uppercase">Child Development Center</span>
                  <Star className="h-3 w-3 text-[#D4AF37]" />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
              <CardDescription>
                Sign in with your email and password
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleLogin}>
              <CardContent className="space-y-4">
                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 pl-10"
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 pl-10 pr-10"
                      autoComplete="current-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {/* Info box */}
                <div className="rounded-xl border bg-[#0080FF]/[0.03] border-[#0080FF]/10 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <Shield className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Secure Login
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                        Contact your administrator if you need an account. No self-registration available.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex-col gap-3 pt-2">
                <Button type="submit" className="w-full h-12 text-base font-semibold bg-gradient-to-r from-[#0080FF] to-[#0059B3] hover:from-[#0059B3] hover:to-[#003D7A] shadow-lg shadow-[#0080FF]/20" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <LogIn className="h-5 w-5 mr-2" />
                      Sign In
                    </>
                  )}
                </Button>

                {/* Quick Login */}
                <div className="w-full">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground whitespace-nowrap">Demo Quick Login</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.entries(roleLabels) as [UserRole, string][]).map(([key, label]) => (
                      <Button
                        key={key}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-[10px] h-auto py-2 px-1.5 leading-tight"
                        onClick={() => handleDemoQuickLogin(key)}
                        disabled={isLoading}
                      >
                        {label.split(' ')[0]}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardFooter>
            </form>
          </Card>

          <p className="text-center text-xs text-muted-foreground">
            © 2025 Creative Mind Child Development Center. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
