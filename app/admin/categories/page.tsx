'use client'

import { useState, useEffect } from 'react'
import { useRequireAdmin } from '@/lib/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { type Category } from '@/types'
import { toast } from 'sonner'
import { Image as ImageIcon, Edit2, Loader2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ImageUploader } from '@/components/image/ImageUploader'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function AdminCategoriesPage() {
  useRequireAdmin()
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [imageUrl, setImageUrl] = useState('')

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/categories')
      if (response.ok) {
        const data = await response.json()
        setCategories(data || [])
      } else {
        toast.error('Failed to fetch categories')
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
      toast.error('Failed to fetch categories')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditClick = (category: Category) => {
    setEditingCategory(category)
    setImageUrl(category.image?.url || category.image_url || '')
    setIsDialogOpen(true)
  }


  const handleSave = async () => {
    if (!editingCategory || !imageUrl) {
      toast.error('Please provide an image URL')
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch(`/api/categories/${editingCategory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: imageUrl,
        }),
      })

      if (response.ok) {
        toast.success('Category image updated successfully')
        setIsDialogOpen(false)
        setEditingCategory(null)
        setImageUrl('')
        fetchCategories()
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to update category image')
      }
    } catch (error) {
      console.error('Error updating category:', error)
      toast.error('Failed to update category image')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setIsDialogOpen(false)
    setEditingCategory(null)
    setImageUrl('')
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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-foreground">Category Management</h1>
              <p className="text-muted-foreground mt-2">
                Manage service category images and settings
              </p>
            </div>
            <Link href="/admin">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardContent className="pt-6">
                    <div className="animate-pulse space-y-4">
                      <div className="h-48 bg-muted rounded-lg" />
                      <div className="h-4 bg-muted rounded w-3/4" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <Card key={category.id} className="overflow-hidden">
                  <div className="relative aspect-video bg-muted">
                    {category.image?.url || category.image_url ? (
                      <Image
                        src={category.image?.url || category.image_url || ''}
                        alt={category.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{category.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {category.count || 0} services
                        </CardDescription>
                      </div>
                      {category.status && (
                        <Badge variant={category.status === 'available' ? 'default' : 'secondary'}>
                          {category.status}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={() => handleEditClick(category)}
                      className="w-full"
                      variant="outline"
                    >
                      <Edit2 className="mr-2 h-4 w-4" />
                      Update Image
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!isLoading && categories.length === 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No categories found</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Edit Category Image Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Update Category Image</DialogTitle>
            <DialogDescription>
              Update the image for {editingCategory?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Current Image Preview */}
            {editingCategory && (editingCategory.image?.url || editingCategory.image_url) && (
              <div>
                <Label>Current Image</Label>
                <div className="relative mt-2 aspect-video bg-muted rounded-lg overflow-hidden">
                  <Image
                    src={editingCategory.image?.url || editingCategory.image_url || ''}
                    alt={editingCategory.name}
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            )}

            {/* Image Uploader */}
            <div>
              <Label>New Image</Label>
              <div className="mt-2">
                <ImageUploader
                  currentImageUrl={imageUrl}
                  onImageChange={async (imageId: string, url: string) => {
                    setImageUrl(url)
                  }}
                  title="Category Image"
                  description="Upload or enter URL for the category image"
                  aspectRatio={16/9}
                  folder="categories"
                />
              </div>
            </div>

            {/* Manual URL Input */}
            <div>
              <Label htmlFor="image-url">Or Enter Image URL</Label>
              <Input
                id="image-url"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="mt-2"
              />
            </div>

            {/* Preview */}
            {imageUrl && (
              <div>
                <Label>Preview</Label>
                <div className="relative mt-2 aspect-video bg-muted rounded-lg overflow-hidden">
                  <Image
                    src={imageUrl}
                    alt="Preview"
                    fill
                    className="object-cover"
                    onError={() => {
                      toast.error('Failed to load image. Please check the URL.')
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || !imageUrl}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Footer showBrand={true} />
    </main>
  )
}

