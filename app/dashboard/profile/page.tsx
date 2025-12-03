'use client'

import { useState, useEffect, useRef } from 'react'
import * as React from 'react'
import { useRequireAuth, useAuth } from '@/lib/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { UserForm } from '@/components/crud'
import { ImageUploader } from '@/components/image/ImageUploader'
import { type User, type Profile } from '@/types'
import { toast } from 'sonner'
// Note: getUserRoleDisplayName uses admin client, so we'll use an API route instead
import {
  User as UserIcon,
  Settings,
  Bell,
  Shield,
  BarChart3,
  Briefcase,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Clock,
  Star,
  TrendingUp,
  Eye,
  Lock,
  Key,
  Smartphone,
  Globe,
  Edit,
  Save,
  X,
  Upload,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'

export default function ProfilePage() {
  useRequireAuth()
  const { user: authUser, userProfile, isLoading: authLoading, refreshUser } = useAuth()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalServices: 0,
    totalReviews: 0,
    averageRating: 0,
    totalBookings: 0,
    responseRate: 0,
    responseTime: 0,
  })
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [isEditingBio, setIsEditingBio] = useState(false)
  const [bioText, setBioText] = useState('')
  const [isSavingBio, setIsSavingBio] = useState(false)
  const [userRoleDisplay, setUserRoleDisplay] = useState<string | null>(null)

  // Fetch user and profile data
  useEffect(() => {
    const fetchData = async () => {
      if (!authUser) {
      setIsLoading(false)
        return
      }

      try {
        // Fetch user
        let userData: User | null = null
        const userResponse = await fetch(`/api/users/${authUser.id}`)
        if (userResponse.ok) {
          userData = await userResponse.json()
          setUser(userData)
        } else if (userResponse.status === 404) {
          // User doesn't exist in public.users yet, sync it from auth.users
          try {
            const syncResponse = await fetch('/api/users/sync', {
              method: 'POST',
            })
            
            if (syncResponse.ok) {
              userData = await syncResponse.json()
              setUser(userData)
            } else {
              const errorData = await syncResponse.json().catch(() => ({}))
              console.error('Failed to sync user:', errorData.error || 'Unknown error')
            }
          } catch (syncError) {
            console.error('Error syncing user:', syncError)
          }
        }

        // Fetch profile (only if user exists)
        if (userData || user) {
          try {
            const profileResponse = await fetch(`/api/profiles?user_id=${authUser.id}`)
            if (profileResponse.ok) {
              const profileData = await profileResponse.json()
              setProfile(profileData)
              setBioText(profileData?.bio || '')
            } else if (profileResponse.status === 404) {
              // Profile doesn't exist yet, create it
              try {
                const createResponse = await fetch('/api/profiles', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ user_id: authUser.id }),
                })
                if (createResponse.ok) {
                  const newProfile = await createResponse.json()
                  setProfile(newProfile)
                } else {
                  const errorData = await createResponse.json().catch(() => ({}))
                  console.warn('Failed to create profile:', errorData.error || 'Unknown error')
                }
              } catch (createError) {
                console.warn('Error creating profile:', createError)
              }
            } else {
              const errorData = await profileResponse.json().catch(() => ({}))
              console.warn('Failed to fetch profile:', errorData.error || 'Unknown error')
            }
          } catch (profileError) {
            console.warn('Error fetching profile:', profileError)
          }
        }

        // Fetch user role from RBAC via API
        if (authUser) {
          try {
            const roleResponse = await fetch(`/api/rbac/user-role-display`)
            if (roleResponse.ok) {
              const roleData = await roleResponse.json()
              setUserRoleDisplay(roleData.roleDisplay)
            }
          } catch (roleError) {
            console.warn('Error fetching user role:', roleError)
          }
        }

        // Fetch stats
        try {
          const statsResponse = await fetch(`/api/stats/dashboard`)
          if (statsResponse.ok) {
            const statsData = await statsResponse.json()
            setStats({
              totalServices: statsData.totalServices || 0,
              totalReviews: statsData.totalReviews || 0,
              averageRating: statsData.averageRating || 0,
              totalBookings: statsData.totalBookings || 0,
              responseRate: statsData.responseRate || 0,
              responseTime: statsData.responseTime || 0,
            })
          } else {
            const errorData = await statsResponse.json().catch(() => ({}))
            console.warn('Failed to fetch stats:', errorData.error || 'Unknown error')
          }
        } catch (statsError) {
          console.warn('Error fetching stats:', statsError)
          }
        } catch (error) {
        console.error('Error fetching profile data:', error)
        } finally {
          setIsLoading(false)
        setIsLoadingStats(false)
      }
    }

    if (authUser && userProfile) {
      setUser(userProfile)
      fetchData()
    } else if (authUser) {
      fetchData()
    } else if (!authLoading && !authUser) {
      setIsLoading(false)
    }
  }, [authUser, userProfile, authLoading])

  const handleUpdate = async (formData: any) => {
    if (!user) return

    try {
      // Update user (first_name, last_name, email)
      const userUpdateData: any = {}
      if (formData.first_name !== undefined) userUpdateData.first_name = formData.first_name
      if (formData.last_name !== undefined) userUpdateData.last_name = formData.last_name
      if (formData.email !== undefined) userUpdateData.email = formData.email

      const userResponse = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userUpdateData),
      })

      const userData = await userResponse.json()

      if (!userResponse.ok) {
        toast.error(userData.error || 'Failed to update user')
        return
      }

      // Update profile (phone, location) if profile exists
      if (profile && (formData.phone !== undefined || formData.location !== undefined)) {
        const profileUpdateData: any = {}
        if (formData.phone !== undefined) profileUpdateData.phone = formData.phone
        if (formData.location !== undefined) profileUpdateData.location = formData.location

        const profileResponse = await fetch(`/api/profiles/${profile.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profileUpdateData),
        })

        if (profileResponse.ok) {
          const updatedProfile = await profileResponse.json()
          setProfile(updatedProfile)
        }
      }

      toast.success('Profile updated successfully')
      setUser(userData)
      // Refresh auth context to update navbar avatar
      await refreshUser()
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Failed to update profile')
    }
  }

  const handleSaveBio = async () => {
    if (!profile || !authUser) return

    setIsSavingBio(true)
    try {
      const response = await fetch(`/api/profiles/${profile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bio: bioText }),
      })

      if (response.ok) {
        const updatedProfile = await response.json()
        setProfile(updatedProfile)
        setIsEditingBio(false)
        toast.success('Bio updated successfully')
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to update bio')
      }
    } catch (error) {
      console.error('Error updating bio:', error)
      toast.error('Failed to update bio')
    } finally {
      setIsSavingBio(false)
    }
  }

  const getUserInitials = () => {
    if (!user) return 'U'
    const firstName = user.first_name || ''
    const lastName = user.last_name || ''
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase()
    }
    return 'U'
  }

  if (isLoading) {
    return (
      <main className="min-h-screen flex flex-col bg-background">
        <Header
          navigationItems={[
            { label: 'Homes', href: '/', active: false },
            { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
            { label: 'Services', href: '/services', badge: 'NEW', active: false },
          ]}
          searchConfig={{
            showSearch: true,
            mobilePlaceholder: 'Anywhere · Any week · Add guests',
          }}
          showThemeToggle={true}
          showUserMenu={true}
          showSearch={true}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-4 w-64 mx-auto" />
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  if (!user) {
    return (
      <main className="min-h-screen flex flex-col bg-background">
        <Header
          navigationItems={[
            { label: 'Homes', href: '/', active: false },
            { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
            { label: 'Services', href: '/services', badge: 'NEW', active: false },
          ]}
          searchConfig={{
            showSearch: true,
            mobilePlaceholder: 'Anywhere · Any week · Add guests',
          }}
          showThemeToggle={true}
          showUserMenu={true}
          showSearch={true}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">User not found</p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Header
        navigationItems={[
          { label: 'Homes', href: '/', active: false },
          { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
          { label: 'Services', href: '/services', badge: 'NEW', active: false },
        ]}
        searchConfig={{
          showSearch: true,
          mobilePlaceholder: 'Anywhere · Any week · Add guests',
        }}
        showThemeToggle={true}
        showUserMenu={true}
        showSearch={true}
      />

      <div className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          {/* Profile Header */}
          <div className="mb-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-6">
                <div className="relative">
                  <Avatar className="h-24 w-24 border-4 border-background shadow-lg" key={profile?.avatar_image_id || 'no-avatar'}>
                    <AvatarImage 
                      src={profile?.avatar_image?.url || undefined} 
                      alt={`${user.first_name} ${user.last_name}`} 
                    />
                    <AvatarFallback className="text-2xl font-semibold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 z-10">
                    <div className="relative">
                      <ImageUploader
                        currentImageUrl={profile?.avatar_image?.url}
                        onImageChange={async (imageId, imageUrl) => {
                          if (!profile) return
                          try {
                            const response = await fetch(`/api/profiles/${profile.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ avatar_image_id: imageId || null }),
                            })

                            if (response.ok) {
                              const updatedProfile = await response.json()
                              // Ensure we have the avatar_image relation
                              if (updatedProfile && !updatedProfile.avatar_image && imageId) {
                                // If the response doesn't include the relation, refetch the profile
                                const refetchResponse = await fetch(`/api/profiles/${profile.id}`)
                                if (refetchResponse.ok) {
                                  const refetchedProfile = await refetchResponse.json()
                                  setProfile(refetchedProfile)
                                } else {
                                  setProfile(updatedProfile)
                                }
                              } else {
                                setProfile(updatedProfile)
                              }
                              // Refresh auth context to update navbar avatar
                              await refreshUser()
                            } else {
                              throw new Error('Failed to update avatar')
                            }
                          } catch (error) {
                            console.error('Error updating avatar:', error)
                            throw error
                          }
                        }}
                        variant="avatar"
                        folder="avatars"
                        title="Crop Avatar"
                        description="Select the area to use for your avatar. The image will be cropped to a square (1:1 aspect ratio)."
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <h1 className="text-3xl font-semibold text-foreground">
                    {user.first_name} {user.last_name}
                  </h1>
                  <p className="text-muted-foreground mt-1">
                    {user.email}
                  </p>
                  {profile?.location && (
                    <div className="flex items-center text-sm text-muted-foreground mt-2">
                      <MapPin className="h-4 w-4 mr-1" />
                      {profile.location}
                    </div>
                  )}
                  {userRoleDisplay && (
                    <Badge variant="secondary" className="mt-2">
                      {userRoleDisplay}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Link href={`/users/${user.id}`}>
                  <Button variant="outline" size="sm">
                    <Eye className="mr-2 h-4 w-4" />
                    View Public Profile
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          {!isLoadingStats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Services</p>
                      <p className="text-2xl font-bold">{stats.totalServices}</p>
                    </div>
                    <Briefcase className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Reviews</p>
                      <p className="text-2xl font-bold">{stats.totalReviews}</p>
                    </div>
                    <Star className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Rating</p>
                      <p className="text-2xl font-bold">
                        {stats.averageRating > 0 ? stats.averageRating.toFixed(1) : 'N/A'}
                      </p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Bookings</p>
                      <p className="text-2xl font-bold">{stats.totalBookings}</p>
                    </div>
                    <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Response Rate</p>
                      <p className="text-2xl font-bold">{stats.responseRate}%</p>
                    </div>
                    <Clock className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Response Time</p>
                      <p className="text-2xl font-bold">
                        {stats.responseTime > 0 ? `${stats.responseTime}h` : 'N/A'}
                      </p>
                    </div>
                    <Clock className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6">
              <TabsTrigger value="overview">
                <UserIcon className="mr-2 h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="professional">
                <Briefcase className="mr-2 h-4 w-4" />
                Professional
              </TabsTrigger>
              <TabsTrigger value="account">
                <Settings className="mr-2 h-4 w-4" />
                Account
              </TabsTrigger>
              <TabsTrigger value="security">
                <Shield className="mr-2 h-4 w-4" />
                Security
              </TabsTrigger>
              <TabsTrigger value="notifications">
                <Bell className="mr-2 h-4 w-4" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="analytics">
                <BarChart3 className="mr-2 h-4 w-4" />
                Analytics
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                    Update your personal information and contact details
              </CardDescription>
            </CardHeader>
            <CardContent>
                  <UserForm 
                    user={user} 
                    profile={profile ?? undefined}
                    onSubmit={handleUpdate}
                    onProfileUpdate={async (updatedProfile) => {
                      setProfile(updatedProfile)
                      // Refresh auth context to update navbar avatar
                      await refreshUser()
                    }}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>About Me</CardTitle>
                      <CardDescription>
                        Tell others about yourself and your expertise
                      </CardDescription>
                    </div>
                    {!isEditingBio && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditingBio(true)}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {isEditingBio ? (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="bio">Bio</Label>
                        <Textarea
                          id="bio"
                          placeholder="Write a brief description about yourself, your experience, and what makes you unique..."
                          value={bioText}
                          onChange={(e) => setBioText(e.target.value)}
                          rows={6}
                          className="mt-2"
                        />
                        <p className="text-sm text-muted-foreground mt-2">
                          {bioText.length}/500 characters
                        </p>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setIsEditingBio(false)
                            setBioText(profile?.bio || '')
                          }}
                          disabled={isSavingBio}
                        >
                          <X className="mr-2 h-4 w-4" />
                          Cancel
                        </Button>
                        <Button onClick={handleSaveBio} disabled={isSavingBio || bioText.length > 500 || bioText.length === 0}>
                          {isSavingBio ? (
                            <>
                              <Clock className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Save
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {profile?.bio ? (
                        <p className="text-foreground whitespace-pre-wrap">{profile.bio}</p>
                      ) : (
                        <p className="text-muted-foreground italic">
                          No bio added yet. Click Edit to add one.
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Professional Tab */}
            <TabsContent value="professional" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Professional Profile</CardTitle>
                  <CardDescription>
                    Manage your professional information, qualifications, and portfolio
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Cover Image */}
                  <div>
                    <Label>Cover Image</Label>
                    <p className="text-sm text-muted-foreground mt-1 mb-4">
                      Upload a cover image to showcase your brand or work (473:159 aspect ratio)
                    </p>
                    <ImageUploader
                      currentImageUrl={profile?.cover_image?.url}
                      onImageChange={async (imageId, imageUrl) => {
                        if (!profile) return
                        try {
                          const response = await fetch(`/api/profiles/${profile.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ cover_image_id: imageId || null }),
                          })

                          if (response.ok) {
                            const updatedProfile = await response.json()
                            setProfile(updatedProfile)
                          } else {
                            throw new Error('Failed to update cover image')
                          }
                        } catch (error) {
                          console.error('Error updating cover image:', error)
                          throw error
                        }
                      }}
                      variant="cover"
                      folder="covers"
                      title="Crop Cover Image"
                      description="Select the area to use for your cover image. The image will be cropped to a 473:159 aspect ratio."
                    />
                  </div>

                  <Separator />

                  <div>
                    <Label>Profile Link</Label>
                    <div className="mt-2 flex items-center space-x-2">
                      <Input
                        value={profile?.profile_link || ''}
                        placeholder="https://yourwebsite.com"
                        disabled
                        className="font-mono"
                      />
                      <Button variant="outline" size="sm" disabled>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Your public profile URL: <Link href={`/users/${user.id}`} className="text-primary hover:underline">{`${typeof window !== 'undefined' ? window.location.origin : ''}/users/${user.id}`}</Link>
                    </p>
                  </div>

                  <Separator />

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold">Qualifications</h3>
                        <p className="text-sm text-muted-foreground">
                          Showcase your education, certifications, and experience
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        <Edit className="mr-2 h-4 w-4" />
                        Manage
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Qualifications management coming soon
                    </p>
                  </div>

                  <Separator />

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold">Portfolio</h3>
                        <p className="text-sm text-muted-foreground">
                          Showcase your best work and projects
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        <Edit className="mr-2 h-4 w-4" />
                        Manage
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Portfolio management coming soon
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Account Tab */}
            <TabsContent value="account" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Account Settings</CardTitle>
                  <CardDescription>
                    Manage your account preferences and settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Address</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {user.email}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      <Mail className="mr-1 h-3 w-3" />
                      Verified
                    </Badge>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Phone Number</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {profile?.phone || 'Not provided'}
                      </p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Account Created</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your password and security preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Password</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Last changed: Never
                      </p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Key className="mr-2 h-4 w-4" />
                      Change Password
                    </Button>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Two-Factor Authentication</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Add an extra layer of security to your account
                      </p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Smartphone className="mr-2 h-4 w-4" />
                      Enable 2FA
                    </Button>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Active Sessions</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Manage devices where you're signed in
                      </p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Globe className="mr-2 h-4 w-4" />
                      View Sessions
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>
                    Choose how you want to be notified about updates and activities
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Notifications</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Receive email updates about your account
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Booking Notifications</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Get notified when someone books your service
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Review Notifications</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Get notified when you receive a new review
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Marketing Emails</Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Receive tips, updates, and promotional content
                      </p>
                    </div>
                    <Switch />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Analytics & Insights</CardTitle>
                  <CardDescription>
                    View your performance metrics and insights
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-4">Performance Overview</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Views</span>
                          <span className="font-semibold">-</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Profile Views</span>
                          <span className="font-semibold">-</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Conversion Rate</span>
                          <span className="font-semibold">-</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-4">Recent Activity</h3>
                      <p className="text-sm text-muted-foreground">
                        Detailed analytics coming soon
                      </p>
                    </div>
                  </div>
            </CardContent>
          </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}
