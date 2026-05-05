# Firebase Admin Setup Guide

Your project uses a specific Firestore database. To make the admin features work, you need to set up Firebase Admin credentials.

## Step 1: Create a Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: **gen-lang-client-0062878527**
3. Click **⚙️ Project Settings** (top left)
4. Go to **Service Accounts** tab
5. Click **Generate New Private Key**
6. Save the JSON file as `.env.local` or set environment variables

## Step 2: Configure Environment Variables

Create a `.env.local` file in the project root with the downloaded credentials:

```env
GOOGLE_APPLICATION_CREDENTIALS=path/to/serviceAccountKey.json
FIREBASE_PROJECT_ID=gen-lang-client-0062878527
FIREBASE_DATABASE_ID=ai-studio-231c0f71-6284-4797-90ec-a0ddc75c8a55
```

**OR** set these environment variables directly:

```bash
# Windows (PowerShell)
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"
$env:FIREBASE_PROJECT_ID="gen-lang-client-0062878527"
$env:FIREBASE_DATABASE_ID="ai-studio-231c0f71-6284-4797-90ec-a0ddc75c8a55"

# Linux/Mac
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"
export FIREBASE_PROJECT_ID="gen-lang-client-0062878527"
export FIREBASE_DATABASE_ID="ai-studio-231c0f71-6284-4797-90ec-a0ddc75c8a55"
```

## Step 3: Important Firestore Rules

The following rules are required for the admin features:

```
match /courseGuides/{guideId} {
  allow read: if isSignedIn();
  allow create: if isAdmin() && isValidId(guideId) && isValidCourseGuide(incoming());
  allow update: if isAdmin() && isValidCourseGuide(incoming());
  allow delete: if isAdmin();
}

match /farms/{farmId} {
  allow get: if isSignedIn() && (isOwner(existing().ownerId) || isAdmin());
  allow list: if isSignedIn() && (resource.data.ownerId == request.auth.uid || isAdmin());
  allow create: if isSignedIn() && isValidId(farmId) && 
                ((isValidFarm(incoming())) || 
                 (isAdmin() && isValidFarmAdmin(incoming())));
  allow update: if (isSignedIn() && (isOwner(existing().ownerId) || isAdmin())) && 
                ((isValidFarm(incoming()) && ...) ||
                 (isAdmin() && ...));
  allow delete: if isAdmin();
}

match /users/{userId} {
  allow delete: if isAdmin();
}
```

**Deploy the rules:**
```bash
firebase deploy --only firestore:rules
```

## Step 4: Verify Setup

Check if everything is working:

```bash
# Terminal 1: Start the server
npm run dev

# Terminal 2: Test an API (after login)
curl http://localhost:3000/api/admin/course-guides \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

You should see either:
- ✅ `{"guides": [], "total": 0}` - Success!
- ❌ `{"error": "..."}` - Check the error in server logs

## Step 5: Create Your First Guide/Farm

1. Go to http://localhost:3000
2. Login with your admin account (email: nothandosphe04@gmail.com)
3. Go to Admin Dashboard
4. Click **Guidelines** tab
5. Click **Add Guide**
6. Fill in the form and click **Create Guide**

## Troubleshooting

### Error: "GOOGLE_APPLICATION_CREDENTIALS not set"
**Fix:** Set the environment variable pointing to your service account JSON file

### Error: "Project ID does not match"
**Fix:** Ensure `FIREBASE_PROJECT_ID` matches: `gen-lang-client-0062878527`

### Error: "Database ID mismatch"
**Fix:** Ensure `FIREBASE_DATABASE_ID` matches: `ai-studio-231c0f71-6284-4797-90ec-a0ddc75c8a55`

### Error: "Permission denied"
**Fix:** 
- Ensure Firestore rules allow admin operations
- Make sure you're logged in as an admin (email: nothandosphe04@gmail.com)
- Run `firebase deploy --only firestore:rules`

### Guides/Farms not appearing
**Fix:**
1. Check browser console for errors
2. Check server logs for API errors
3. Verify the Firestore collection exists in Firebase Console
4. Manually add a document if collection is empty

## Project Configuration

**Firebase Project:** gen-lang-client-0062878527  
**Firestore Database:** ai-studio-231c0f71-6284-4797-90ec-a0ddc75c8a55  
**Admin Email:** nothandosphe04@gmail.com

## Next Steps

After setup:
1. ✅ Create course guidelines
2. ✅ Add farms to the system
3. ✅ Create farmer accounts
4. ✅ Edit farmer information
5. ✅ Manage all resources through admin dashboard
