# OpenKitchen

Phase 0: Kitchen (fridge, pantry, freezer, spice rack with plenty / low / out), Gear, an Activity log that every action writes to, and password sync across phone and laptop.

## Run locally

```
npm install
npm run dev
```

Sync only works on the deployed site (it needs the `/api/sync` function).

## Deploy to Vercel

1. Push this folder to a new GitHub repo and import it in Vercel (framework: Vite).
2. In the project, go to Storage, create a Blob store, and connect it. That adds `BLOB_READ_WRITE_TOKEN` automatically.
3. In Settings, Environment Variables, add `SYNC_PASSWORD` with your sync password.
4. Redeploy. On your phone, open the site, tap "Set up sync", and enter the same password. Do the same on your laptop.

On iPhone, use Share, Add to Home Screen to install it like an app.

## How data works

- Everything saves on the device first, so it works offline in the kitchen and at the store.
- With sync on, the app merges a few seconds after each change: the newest edit to each item wins, and activity from both devices is combined.
- The synced file name comes from a hash of your password, so its address can't be guessed.

## Hooks for the companion

Every action writes an event (`item_added`, `restocked`, `running_low`, `ran_out`, `item_removed`, `gear_added`, `gear_removed`) to `state.events`. The round window next to the status ticket is where she'll live.
