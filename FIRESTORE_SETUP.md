# Firestore Setup Guide

## Collections Initialization

The application uses the following Firestore collections:

### 1. **courseGuides**
- Stores agricultural course guidelines and educational content
- Admin only can create, edit, and delete
- All users can read

### 2. **farms**
- Stores farm information
- Farmers can manage their own farms
- Admins can manage all farms
- Fields: `name`, `location`, `size` (hectares), `ownerId`, `isActive`, `createdAt`, `updatedAt`

### 3. **users**
- Stores user profiles (farmers and admins)
- Fields: `name`, `email`, `role`, `isActive`, `createdAt`, `updatedAt`

### 4. **activityLogs**
- Stores farm activity records
- Created by farmers
- Admins can view all

### 5. **roadmaps**
- Stores farm roadmap/plans
- Created by farmers

### 6. **reminders**
- Stores user reminders
- Personal to each user

## Setup Instructions

### Manual Setup (Recommended for first time)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Go to Firestore Database
4. Create a new database (if not already created)
5. The collections will be created automatically when you:
   - Create your first admin user
   - Add the first course guide
   - Add the first farm
   - Add the first farmer

### Programmatic Setup

To initialize collections programmatically:

```bash
# Build the initialization script
npx tsc init-firestore.ts --lib es2020 --module es2020 --moduleResolution node

# Run the initialization
node init-firestore.js
```

## Firestore Rules Update

The `firestore.rules` file has been updated to:
- ✅ Allow admins to delete course guides
- ✅ Allow admins to delete farms
- ✅ Allow admins to delete users
- ✅ Allow admins to create/edit farms without owner restrictions

## Testing the Setup

### Test Course Guides API
```bash
# Add a guide
curl -X POST http://localhost:3000/api/admin/course-guides \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "title": "Tomato Farming Guide",
    "content": "Detailed tomato farming instructions..."
  }'

# Get guides
curl http://localhost:3000/api/admin/course-guides \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Delete a guide
curl -X DELETE http://localhost:3000/api/admin/course-guides/GUIDE_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Test Farms API
```bash
# Add a farm
curl -X POST http://localhost:3000/api/admin/farms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "name": "Green Valley Farm",
    "location": "Northern Province",
    "size": 15.5
  }'

# Get farms
curl http://localhost:3000/api/admin/farms \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Update a farm
curl -X PUT http://localhost:3000/api/admin/farms/FARM_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "name": "Green Valley Farm Updated",
    "location": "Northern Province",
    "size": 20
  }'

# Delete a farm
curl -X DELETE http://localhost:3000/api/admin/farms/FARM_ID \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## Troubleshooting

### Issue: "Permission denied" errors
**Solution:** 
- Make sure you're logged in as an admin user
- Check that your email matches the admin email in Firestore rules
- Verify the Firestore rules have been deployed

### Issue: "Collection not found" or empty results
**Solution:**
- Create the first document in each collection through the UI or API
- The collection is automatically created when the first document is added
- Use the initialization script if needed

### Issue: API returns 500 errors
**Solution:**
- Check Firebase Admin SDK credentials in `server.ts`
- Verify environment variables are set correctly
- Check server logs for specific error messages

## Environment Variables

Make sure these are set in your `.env` file:
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## Next Steps

1. ✅ Update Firestore rules (done - `firestore.rules`)
2. ✅ Verify API endpoints are correct (done - `server.ts`)
3. Next: Deploy the updated Firestore rules to Firebase
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Test the admin dashboard with the new functionality
