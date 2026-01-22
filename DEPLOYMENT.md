# Deployment Guide - School Supplies POS

## Prerequisites

1. **Supabase Project**: Create a project at [supabase.com](https://supabase.com)
2. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
3. **GitHub Repository**: Push this code to a GitHub repository

## Database Setup

### 1. Run Database Schema

Go to your Supabase project > SQL Editor and run the following files in order:

1. `supabase/schema.sql` - Creates all tables and functions
2. `supabase/rls.sql` - Sets up Row Level Security policies

### 2. Create Initial Admin User

1. Go to Authentication > Users in Supabase dashboard
2. Click "Add User" and create an admin user with email/password
3. Note the user's UUID
4. Go to SQL Editor and run:

```sql
INSERT INTO profiles (id, full_name, role)
VALUES ('YOUR_USER_UUID', 'Admin Name', 'admin');
```

### 3. Create Cashier Users (Optional)

Repeat the above process with role = 'cashier':

```sql
INSERT INTO profiles (id, full_name, role)
VALUES ('CASHIER_USER_UUID', 'Cashier Name', 'cashier');
```

## Vercel Deployment

### 1. Connect Repository

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New Project"
3. Import your GitHub repository
4. Select the `school-supplies-pos` folder as the root directory (if applicable)

### 2. Configure Environment Variables

Add the following environment variables in Vercel:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Deploy

Click "Deploy" and wait for the build to complete.

## Post-Deployment

### 1. Update Supabase Auth Settings

1. Go to Supabase > Authentication > URL Configuration
2. Add your Vercel URL to "Site URL"
3. Add your Vercel URL to "Redirect URLs" (e.g., `https://your-app.vercel.app/**`)

### 2. Test the Application

1. Visit your deployed URL
2. Login with the admin credentials
3. Add some categories and products
4. Test the POS flow with a sale

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

## Troubleshooting

### "Invalid login credentials"
- Ensure the user exists in Supabase Auth
- Ensure there's a corresponding profile record

### "Permission denied" errors
- Check that RLS policies were applied correctly
- Verify the user's role in the profiles table

### Sales not processing
- Ensure the `create_sale` function was created
- Check that products have sufficient stock

## Security Notes

- Never expose the Supabase service role key in client-side code
- All database operations use RLS policies for access control
- The `create_sale` function runs with SECURITY DEFINER for atomic transactions
