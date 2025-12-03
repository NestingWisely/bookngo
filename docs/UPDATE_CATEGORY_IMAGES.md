# How to Update Service Category Images

This guide explains the different methods to update images for service categories in BookNGo.

## Overview

Category images are stored in the `images` table and linked to categories via the `image_id` foreign key in the `categories` table. Each category should have a unique image.

## Method 1: Using the Script (Recommended)

The easiest way to update a single category image is using the provided script:

```bash
npx tsx scripts/update-category-image.ts <category-name-or-id> <image-url>
```

### Examples:

```bash
# Update by category name
npx tsx scripts/update-category-image.ts Photography https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=500&fit=crop

# Update by category slug
npx tsx scripts/update-category-image.ts photography https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=500&fit=crop

# Update by category ID
npx tsx scripts/update-category-image.ts abc123-def456-789 https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=500&fit=crop
```

The script will:
1. Find the category by name, slug, or ID
2. Create a new image record in the `images` table
3. Update the category's `image_id` to point to the new image
4. Verify the update was successful

## Method 2: Bulk Update All Categories

To update all categories at once, use the bulk update script:

```bash
npx tsx scripts/replace-category-images-new-urls.ts
```

**Note:** You'll need to edit the script first to add your image URLs. Open `scripts/replace-category-images-new-urls.ts` and update the `NEW_CATEGORY_IMAGES` object:

```typescript
const NEW_CATEGORY_IMAGES: Record<string, string> = {
  'Photography': 'https://your-image-url-here.jpg',
  'Chefs': 'https://your-image-url-here.jpg',
  'Massage': 'https://your-image-url-here.jpg',
  // ... add all categories
}
```

## Method 3: Using the API

You can also update category images programmatically via the API:

### Update via API Endpoint

```typescript
// PUT /api/categories/[id]
const response = await fetch(`/api/categories/${categoryId}`, {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    image_url: 'https://example.com/new-image.jpg'
  })
})
```

The API will:
- Create a new image record if `image_url` is provided
- Update the category's `image_id` to the new image
- Return the updated category with the new image

### Example using the updateCategory function:

```typescript
import { updateCategory } from '@/lib/supabase/crud'

const updated = await updateCategory(categoryId, {
  image_url: 'https://example.com/new-image.jpg'
})
```

## Method 4: Direct Database Update (Advanced)

If you need to update directly in the database:

1. **Create a new image record:**
```sql
INSERT INTO images (url, alt_text, user_id)
VALUES ('https://example.com/image.jpg', 'Category image for Photography', NULL)
RETURNING id;
```

2. **Update the category:**
```sql
UPDATE categories
SET image_id = '<image-id-from-step-1>'
WHERE name = 'Photography';
```

## Important Notes

1. **Unique Images**: Each category should have its own unique image. The scripts automatically create new image records to avoid sharing images between categories.

2. **Image URLs**: You can use:
   - Direct image URLs (e.g., `https://example.com/image.jpg`)
   - Unsplash URLs with parameters (e.g., `https://images.unsplash.com/photo-123?w=400&h=500&fit=crop`)
   - Any publicly accessible image URL

3. **Image Format**: The system accepts any image format (JPG, PNG, WebP, etc.) as long as the URL is accessible.

4. **Verification**: After updating, you can verify the changes by:
   - Checking the category in the database
   - Viewing the category on the frontend
   - Running the verification script: `npx tsx scripts/verify-category-images-display.ts`

## Troubleshooting

### Category Not Found
- Make sure you're using the exact category name (case-sensitive)
- Try using the category slug instead
- Or use the category ID directly

### Image Not Displaying
- Verify the image URL is publicly accessible
- Check that the image URL is valid (try opening it in a browser)
- Ensure the `image_id` was updated correctly in the database

### Multiple Categories Sharing Same Image
- Run the ensure-unique script: `npx tsx scripts/ensure-unique-category-images.ts`
- This will create unique images for each category

## Related Scripts

- `scripts/update-category-image.ts` - Update a single category image
- `scripts/replace-category-images-new-urls.ts` - Bulk update all categories
- `scripts/ensure-unique-category-images.ts` - Ensure each category has a unique image
- `scripts/verify-category-images-display.ts` - Verify category images are displaying correctly
- `scripts/check-category-images.ts` - Check for image reuse between categories

