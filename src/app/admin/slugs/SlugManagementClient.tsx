/**
 * Slug Management Client Component
 *
 * Interactive client-side component for managing URL slugs and redirects.
 * Handles real-time slug validation, conflict checking, and admin actions.
 */

"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { generateSlug, sanitizeSlug, isValidSlug, generateSlugVariants } from "@/lib/slug-utils"

const truncate = (str: string, len: number) => str.length > len ? str.slice(0, len) + "…" : str
import {
  slugExists,
  slugExistsForEntity,
  getSlugsByEntityType,
  getSlugsByEntityId,
  createSlug,
  updateSlugStatus,
  archiveSlug,
} from "@/database/slug-service"
import {
  createRedirect,
  getAllRedirects,
  getRedirectByOldSlugFn,
  archiveRedirectFn,
} from "@/database/slug-service"
import { Button, Input, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Badge, Table, TableRow, TableCell, TableHead, TableBody, Card, CardContent, CardHeader, CardTitle, Alert, AlertTitle } from "@/components/ui"
import { Search, Check, AlertCircle, Loader2, Trash2, Archive, RefreshCw, Edit, ExternalLink, Eye, Plus, ArrowRight, ArrowRightLeft, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

type EntityType = "Product" | "Blog" | "Page" | "Category" | "Editor" | "Project"
type SlugStatus = "active" | "archived"

type RedirectType = 301 | 302 | 307

interface SlugRecord {
  id: string
  slug: string
  entityType: EntityType
  entityId: string
  status: SlugStatus
  createdAt: Date
  entityTitle?: string
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string
}

interface RedirectRecord {
  id: string
  oldSlug: string
  newSlug: string
  redirectType: RedirectType
  status: SlugStatus
  createdAt: Date
}

interface ValidationResult {
  status: "empty" | "checking" | "available" | "taken"
  message?: string
}

export default function SlugManagementClient() {
  // State
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<"slugs" | "redirects">("slugs")
  const [selectedEntity, setSelectedEntity] = useState<EntityType>("Product")
  const [newSlugTitle, setNewSlugTitle] = useState("")
  const [customSlug, setCustomSlug] = useState("")
  const [slugToEdit, setSlugToEdit] = useState<{ id: string; slug: string; entityTitle?: string; seoTitle?: string; seoDescription?: string; seoKeywords?: string } | null>(null)
  const [newSlugValue, setNewSlugValue] = useState("")
  const [isEditing, setIsEditing] = useState(false)
  const [showAlert, setShowAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState("")
  const [isCreatingRedirect, setIsCreatingRedirect] = useState(false)
  const [redirectOldSlug, setRedirectOldSlug] = useState("")
  const [redirectNewSlug, setRedirectNewSlug] = useState("")
  const [confirmingArchive, setConfirmingArchive] = useState<{ id: string; type: "slug" | "redirect" } | null>(null)
  const [validation, setValidation] = useState<ValidationResult>({ status: "empty" })
  const [slugs, setSlugs] = useState<SlugRecord[]>([])
  const [redirects, setRedirects] = useState<RedirectRecord[]>([])
  const [loading, setLoading] = useState(true)

  const newSlugInputRef = useRef<HTMLInputElement>(null)

  const { toast } = useToast()

  const entities: EntityType[] = ["Product", "Blog", "Page", "Category", "Editor", "Project"]

  // Load data on mount and when filters change
  useEffect(() => {
    loadData()
  }, [searchQuery, activeTab, selectedEntity])

  async function loadData() {
    setLoading(true)
    try {
      const activeSlugs = await getSlugsByEntityType(selectedEntity)
      setSlugs(activeSlugs)

      const allRedirects = await getAllRedirects()
      setRedirects(allRedirects.filter(r => r.status === "active"))
    } catch (error) {
      console.error("Failed to load slug data:", error)
      toast({
        title: "Error",
        description: "Failed to load slug management data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Generate slug from title
  const handleGenerateSlug = useCallback((title: string) => {
    return generateSlug(title, { maxLength: 75, removeStopWords: true })
  }, [])

  // Debounced slug availability check
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!customSlug.trim()) {
        setValidation({ status: "empty" })
        return
      }

      setValidation({ status: "checking" })

      try {
        const exists = await slugExists(customSlug, selectedEntity)
        if (exists) {
          const forEntity = await slugExistsForEntity(customSlug, selectedEntity, "current")
          setValidation({
            status: "taken",
            message: forEntity
              ? "This slug is already assigned to this entity"
              : "This slug is already taken by another entity",
          })
        } else {
          setValidation({ status: "available", message: "Slug is available!" })
        }
      } catch (error) {
        console.error("Validation error:", error)
        setValidation({ status: "empty" })
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [customSlug, selectedEntity])

  // Create new slug
  const handleCreateSlug = useCallback(async () => {
    if (!newSlugTitle.trim() && !customSlug.trim()) {
      toast({
        title: "Error",
        description: "Please enter a title or custom slug",
        variant: "destructive",
      })
      return
    }

    // Use custom slug if provided, otherwise generate from title
    const slugToUse = customSlug || handleGenerateSlug(newSlugTitle)

    if (!slugToUse) return

    try {
      // Check availability
      const isTaken = await slugExists(slugToUse, selectedEntity)

      if (isTaken) {
        // Try generating variants
        const variants = generateSlugVariants(newSlugTitle, 3)

        for (const variant of variants) {
          const isVariantTaken = await slugExists(variant, selectedEntity)
          if (!isVariantTaken) {
            await createSlug(variant, selectedEntity, "temp")
            toast({
              title: "Success",
              description: `Slug created: "${variant}" (auto-selected due to conflict)`,
            })
            await loadData()
            return
          }
        }

        toast({
          title: "Conflict",
          description: "All slug variants are already taken. Please choose a custom slug.",
          variant: "destructive",
        })
        return
      }

      // Create the slug
      await createSlug(slugToUse, selectedEntity, "temp")
      toast({
        title: "Success",
        description: `Slug created: "${slugToUse}"`,
      })
      await loadData()

      // Clear form
      setCustomSlug("")
    } catch (error) {
      console.error("Failed to create slug:", error)
      toast({
        title: "Error",
        description: "Failed to create slug. Please try again.",
        variant: "destructive",
      })
    }
  }, [newSlugTitle, customSlug, selectedEntity, handleGenerateSlug, toast, loadData])

  // Update slug
  const handleUpdateSlug = useCallback(async () => {
    if (!slugToEdit || !newSlugValue.trim()) return

    setIsEditing(true)
    try {
      // Check if new slug is taken
      const isTaken = await slugExists(newSlugValue, selectedEntity)

      if (isTaken && newSlugValue !== slugToEdit.slug) {
        toast({
          title: "Conflict",
          description: "This slug is already taken. Please choose a different one.",
          variant: "destructive",
        })
        return
      }

      // Update the slug with SEO fields
      // Note: This creates a 301 redirect from old to new slug
      // SEO fields (seoTitle, seoDescription, seoKeywords) are preserved from the original slug
      // and can be edited in the edit modal before updating
      await createRedirect(slugToEdit.slug, newSlugValue, 301)

      toast({
        title: "Success",
        description: `Slug updated: "${slugToEdit.slug}" → "${newSlugValue}". 301 redirect created.`,
      })

      await loadData()
      setSlugToEdit(null)
      setNewSlugValue("")
    } catch (error) {
      console.error("Failed to update slug:", error)
      toast({
        title: "Error",
        description: "Failed to update slug. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsEditing(false)
    }
  }, [slugToEdit, newSlugValue, selectedEntity, loadData, toast])

  // Archive slug/redirect confirmation
  const handleArchive = useCallback(async (id: string, type: "slug" | "redirect") => {
    if (confirmingArchive?.id === id) {
      try {
        if (type === "slug") {
          await archiveSlug(id)
        } else {
          await archiveRedirectFn(id)
        }
        toast({
          title: "Success",
          description: "Item archived successfully",
        })
        await loadData()
      } catch (error) {
        console.error("Failed to archive:", error)
        toast({
          title: "Error",
          description: "Failed to archive item",
          variant: "destructive",
        })
      }
      setConfirmingArchive(null)
    }
  }, [confirmingArchive, loadData, toast])

  // Create redirect
  const handleCreateRedirect = useCallback(async () => {
    if (!redirectOldSlug || !redirectNewSlug) {
      toast({
        title: "Error",
        description: "Please provide both old slug and new slug",
        variant: "destructive",
      })
      return
    }

    try {
      await createRedirect(redirectOldSlug, redirectNewSlug, 301)
      toast({
        title: "Success",
        description: `301 redirect created: ${redirectOldSlug} → ${redirectNewSlug}`,
      })
      await loadData()
      setRedirectOldSlug("")
      setRedirectNewSlug("")
    } catch (error) {
      console.error("Failed to create redirect:", error)
      toast({
        title: "Error",
        description: "Failed to create redirect. Please try again.",
        variant: "destructive",
      })
    }
  }, [redirectOldSlug, redirectNewSlug, loadData, toast])

  // Edit slug handler
  const handleEditSlug = useCallback((slug: SlugRecord) => {
    setSlugToEdit({ id: slug.id, slug: slug.slug, entityTitle: slug.entityTitle || "" })
    setNewSlugValue(slug.slug)
  }, [])

  // Filter slugs by search query
  const filteredSlugs = slugs.filter(slug =>
    slug.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
    slug.entityId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (slug.entityTitle || "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Filter redirects by search query
  const filteredRedirects = redirects.filter(redirect =>
    redirect.oldSlug.toLowerCase().includes(searchQuery.toLowerCase()) ||
    redirect.newSlug.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            {activeTab === "slugs" ? "URL Slug Management" : "Redirect Management"}
          </h1>
          <div className="flex items-center gap-3">
            <div className="w-48">
            <Select
              value={selectedEntity}
              onValueChange={(value: string) => setSelectedEntity(value as EntityType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select entity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Product">Products</SelectItem>
                <SelectItem value="Blog">Blog Posts</SelectItem>
                <SelectItem value="Page">Pages</SelectItem>
                <SelectItem value="Category">Categories</SelectItem>
                <SelectItem value="Editor">Editors</SelectItem>
                <SelectItem value="Project">Projects</SelectItem>
              </SelectContent>
            </Select>
            </div>

            <Button
              variant="outline"
              onClick={() => setActiveTab(activeTab === "slugs" ? "redirects" : "slugs")}
            >
              {activeTab === "slugs" ? <ExternalLink className="h-4 w-4 mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}
              {activeTab === "slugs" ? "Redirects" : "Slugs"}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Slug Creation Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create New Slug
            </CardTitle>
            <p className="text-sm text-gray-500">
              Auto-generate SEO-friendly slugs from titles or enter custom slugs
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Page Title (for auto-generation)
                </label>
                <Input
                  placeholder="Enter page title... (e.g., 'Best SEO Practices for 2024')"
                  onChange={(e) => setNewSlugTitle(e.target.value)}
                  value={newSlugTitle}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom Slug (optional)
                </label>
                <Input
                  placeholder="e.g., 'best-seo-practices-2024'"
                  onChange={(e) => setCustomSlug(e.target.value)}
                  value={customSlug}
                />
              </div>
            </div>

            {/* Generated slug preview */}
            {newSlugTitle && (
              <div className="p-3 bg-gray-50 rounded border border-gray-200">
                <p className="text-sm text-gray-500 font-medium">
                  Auto-generated: <code className="bg-white px-2 py-1 rounded text-blue-600 font-mono">
                    {handleGenerateSlug(newSlugTitle)}
                  </code>
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Max 75 chars • lowercase • hyphens for spaces • stop words removed
                </p>
              </div>
            )}

            {/* Custom slug validation indicator */}
            {customSlug && (
              <div className={`p-3 rounded border flex items-center gap-3 ${
                validation.status === "checking" ? "bg-yellow-50 border-yellow-200" :
                validation.status === "available" ? "bg-green-50 border-green-200" :
                validation.status === "taken" ? "bg-red-50 border-red-200" :
                "bg-gray-50 border-gray-200"
              }`}>
                {validation.status === "checking" && (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-yellow-600" />
                    <span className="text-yellow-700">Checking availability...</span>
                  </>
                )}
                {validation.status === "available" && (
                  <>
                    <Check className="h-5 w-5 text-green-600" />
                    <span className="text-green-700">{validation.message}</span>
                  </>
                )}
                {validation.status === "taken" && (
                  <>
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <span className="text-red-700">{validation.message}</span>
                  </>
                )}
                {validation.status === "empty" && (
                  <>
                    <span className="text-gray-500">Enter a slug to check availability</span>
                  </>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                onClick={handleCreateSlug}
                disabled={!newSlugTitle.trim() && !customSlug.trim()}
                className="flex-1 lg:flex-none"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Slug
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setCustomSlug("")
                  setNewSlugTitle("")
                  setValidation({ status: "empty" })
                }}
                className="w-24"
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Entity-specific slugs table */}
        {activeTab === "slugs" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{selectedEntity} Slugs {searchQuery ? `(showing "${searchQuery}")` : ""}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchQuery("")}
                  disabled={!searchQuery}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
                  <p className="text-gray-500 mt-2">Loading slugs...</p>
                </div>
              ) : filteredSlugs.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-gray-300" />
                  <p className="text-gray-500 mt-2">
                    No slugs found for {selectedEntity}. Create one using the form above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell className="w-1/5">Slug</TableCell>
                        <TableCell className="w-1/10">Entity ID</TableCell>
                        <TableCell className="w-2/5">Entity Title</TableCell>
                        <TableCell className="w-1/5">Status</TableCell>
                        <TableCell className="w-2/5">
                          <div className="text-xs text-gray-500">
                            <div>Title: —</div>
                            <div>Keywords: —</div>
                            <div>Description: —</div>
                          </div>
                        </TableCell>
                        <TableCell className="w-1/10 text-right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredSlugs.map((slug) => (
                        <TableRow key={slug.id} className="hover:bg-gray-50">
                          <TableCell>
                            <code className="cursor-pointer text-sm text-blue-600 hover:underline font-mono"
                              onClick={() => handleEditSlug(slug)}
                              title="Click to edit"
                            >
                              {slug.slug}
                            </code>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-400 text-xs font-mono">
                              {slug.entityId.substring(0, 8)}...
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-600 max-w-[200px] truncate block">
                              {slug.entityTitle || "—"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={slug.status === "active" ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {slug.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="w-2/5">
                            <div className="text-xs text-gray-500">
                              <div>Title: {slug.entityTitle || "—"}</div>
                              <div>Keywords: {slug.seoKeywords || "—"}</div>
                              <div>Description: {slug.seoDescription ? truncate(slug.seoDescription, 60) : "—"}</div>
                            </div>
                          </TableCell>
                          <TableCell className="w-1/10 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleEditSlug(slug)}
                                title="Edit slug"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setConfirmingArchive({ id: slug.id, type: "slug" })}
                                className="text-red-600 hover:text-red-700"
                                title="Archive slug"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Redirects table */}
        {activeTab === "redirects" && (
          <Card>
            <CardHeader>
              <CardTitle>URL Redirects (301 Permanent)</CardTitle>
              <p className="text-sm text-gray-500 mt-1">
                Manage 301 redirects to preserve SEO equity when URLs change
              </p>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
                  <p className="text-gray-500 mt-2">Loading redirects...</p>
                </div>
              ) : filteredRedirects.length === 0 ? (
                <div className="text-center py-8">
                  <ArrowRightLeft className="h-12 w-12 mx-auto text-gray-300" />
                  <p className="text-gray-500 mt-2">
                    No redirects found. Create a redirect using the form below.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell className="w-1/3">Old URL (Source)</TableCell>
                        <TableCell className="w-1/3">New URL (Destination)</TableCell>
                        <TableCell className="w-1/6">Type</TableCell>
                        <TableCell className="w-1/6">Status</TableCell>
                        <TableCell className="w-1/6 text-right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredRedirects.map((redirect) => (
                        <TableRow key={redirect.id} className="hover:bg-gray-50">
                          <TableCell>
                            <code className="cursor-pointer text-sm text-blue-600 hover:underline font-mono"
                              onClick={() => setRedirectOldSlug(redirect.oldSlug)}
                              title="Click to copy old slug"
                            >
                              {redirect.oldSlug}
                            </code>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm text-gray-600 font-mono">
                              {redirect.newSlug}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={redirect.redirectType === 301 ? "default" : redirect.redirectType === 302 ? "secondary" : "destructive"}
                              className="text-xs"
                            >
                              {redirect.redirectType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={redirect.status === "active" ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {redirect.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setConfirmingArchive({ id: redirect.id, type: "redirect" })}
                              className="text-red-600 hover:text-red-700"
                              title="Archive redirect"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Create Redirect Form */}
        {activeTab === "redirects" && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-800">
                <Plus className="h-5 w-5" />
                Create 301 Redirect
              </CardTitle>
              <p className="text-sm text-green-600">
                Preserve SEO equity by redirecting old URLs to new ones
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Old Slug (current URL to redirect)
                  </label>
                  <Input
                    placeholder="e.g., 'old-blog-post'"
                    onChange={(e) => setRedirectOldSlug(e.target.value)}
                    value={redirectOldSlug}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Slug (destination URL)
                  </label>
                  <Input
                    placeholder="e.g., 'new-seo-optimized-post'"
                    onChange={(e) => setRedirectNewSlug(e.target.value)}
                    value={redirectNewSlug}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleCreateRedirect}
                  disabled={!redirectOldSlug || !redirectNewSlug}
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Create 301 Redirect
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setRedirectOldSlug("")
                    setRedirectNewSlug("")
                  }}
                >
                  Clear
                </Button>
              </div>

              {/* Preview section */}
              {redirectOldSlug && redirectNewSlug && (
                <div className="p-3 bg-green-50 rounded border border-green-200">
                  <p className="text-xs text-green-700 font-medium flex items-center gap-2">
                    <ArrowRight className="h-3 w-3" />
                    <strong>301 Redirect:</strong> {redirectOldSlug} → {redirectNewSlug}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    This will permanently redirect traffic from old URL to new URL, preserving SEO equity and search rankings.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Slug Edit Modal */}
        {slugToEdit && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl border border-gray-200 animate-in fade-in zoom-in-95 duration-200">
              <CardHeader>
                <CardTitle>Edit Slug</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Updating: <code className="bg-gray-100 px-1 rounded text-xs">{slugToEdit.slug}</code>
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Slug
                  </label>
                  <Input
                    ref={newSlugInputRef}
                    placeholder="e.g., 'new-optimized-slug'"
                    onChange={(e) => setNewSlugValue(e.target.value)}
                    value={newSlugValue}
                  />
                </div>

                {/* SEO Fields */}
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SEO Title
                  </label>
                  <Input
                    placeholder="e.g., 'Best SEO Practices for 2024'"
                    onChange={(e) => setSlugToEdit(prev => prev ? { ...prev, seoTitle: e.target.value } : null)}
                    value={slugToEdit.seoTitle || ""}
                  />
                  <p className="text-xs text-gray-500">Max 60 characters for SEO title</p>

                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SEO Description
                  </label>
                  <textarea
                    placeholder="e.g., 'Learn SEO tips to improve your rankings in 2024'"
                    onChange={(e) => setSlugToEdit(prev => prev ? { ...prev, seoDescription: e.target.value } : null)}
                    value={slugToEdit.seoDescription || ""}
                    rows={3}
                    className="flex h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <p className="text-xs text-gray-500">Max 160 characters for SEO description</p>

                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SEO Keywords
                  </label>
                  <Input
                    placeholder="e.g., 'seo, search, optimization, 2024'"
                    onChange={(e) => setSlugToEdit(prev => prev ? { ...prev, seoKeywords: e.target.value } : null)}
                    value={slugToEdit.seoKeywords || ""}
                  />
                  <p className="text-xs text-gray-500">Comma-separated keywords</p>
                </div>

                {/* Generated slug preview */}
                {newSlugValue && (
                  <div className="p-2 bg-blue-50 rounded border border-blue-200">
                    <p className="text-xs text-blue-600">
                      Preview: <code className="bg-white px-1 rounded">
                        {handleGenerateSlug(newSlugValue)}
                      </code>
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={() => {
                      setSlugToEdit(null)
                      setNewSlugValue("")
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUpdateSlug}
                    disabled={isEditing || !newSlugValue.trim() || newSlugValue === slugToEdit.slug}
                    className="flex-1"
                  >
                    {isEditing ? (
                      <Loader2 className="mr-2 animate-spin h-4 w-4" />
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Update Slug
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </div>
          </div>
        )}

        {/* Confirmation Modals */}
        {/* Archive Slug Modal */}
        {confirmingArchive?.id && confirmingArchive.type === "slug" && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Archive Slug?</h3>
              </div>
              <p className="text-gray-600 mb-6">
                Are you sure you want to archive slug <strong>{confirmingArchive.id}</strong>?
                <br />
                <span className="text-sm text-gray-500">
                  This will soft-delete the slug record but preserve any associated content.
                  The slug will no longer be active but can be restored later.
                </span>
              </p>
              <div className="flex gap-4 justify-end">
                <Button
                  onClick={() => setConfirmingArchive(null)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleArchive(confirmingArchive.id, "slug")}
                  variant="destructive"
                  className="flex-1"
                >
                  Archive
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Archive Redirect Modal */}
        {confirmingArchive?.id && confirmingArchive.type === "redirect" && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Archive Redirect?</h3>
              </div>
              <p className="text-gray-600 mb-6">
                Are you sure you want to archive this redirect?
                <br />
                <span className="text-sm text-gray-500">
                  This will soft-delete the redirect record. The old URL will no longer
                  redirect to the new URL, which may result in 404 errors for users
                  and search engines.
                </span>
              </p>
              <div className="flex gap-4 justify-end">
                <Button
                  onClick={() => setConfirmingArchive(null)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleArchive(confirmingArchive.id, "redirect")}
                  variant="destructive"
                  className="flex-1"
                >
                  Archive
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Conflict Alert (for create slug) */}
        {showAlert && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{alertMessage}</AlertTitle>
            <p className="text-sm text-gray-500 mt-2">
              The slug is already taken. Please choose a different slug or use a custom one.
            </p>
          </Alert>
        )}
      </main>
    </div>
  )
}