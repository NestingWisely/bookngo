# Auto-Linker for Orphaned Services

This script automatically links services without `user_id` to available users from `auth.users` who don't have any services yet.

## Features

- **Automatic Background Processing**: Runs continuously in the background, checking for orphaned services at regular intervals
- **Batch Processing**: Processes services in configurable batches to avoid overwhelming the database
- **Graceful Shutdown**: Handles SIGINT/SIGTERM signals for clean shutdown
- **Error Handling**: Continues processing even if individual updates fail
- **Logging**: Provides clear console output with timestamps

## Usage

### Run Continuously (Background Mode)

```bash
npm run auto-link-services
```

This will:
- Check for orphaned services every 60 seconds
- Process up to 50 services per batch
- Run until stopped with `Ctrl+C`

### Run Once and Exit

```bash
npm run auto-link-services:once
```

This will:
- Check for orphaned services once
- Process up to 50 services
- Exit when complete

### Custom Configuration

```bash
# Check every 5 minutes, process 100 services per batch
npx tsx scripts/auto-link-orphaned-services.ts --interval 300 --batch-size 100

# Run once with custom batch size
npx tsx scripts/auto-link-orphaned-services.ts --once --batch-size 25
```

## Command Line Options

- `--interval <seconds>` - How often to check for orphaned services (default: 60)
- `--batch-size <number>` - Number of services to process per batch (default: 50)
- `--once` - Run once and exit instead of running continuously
- `--help` - Show help message

## How It Works

1. **Find Orphaned Services**: Queries for services where `user_id IS NULL`
2. **Find Available Users**: Gets users from `public.users` who don't have any services yet
3. **Match and Link**: Assigns orphaned services to available users (cycling through users if needed)
4. **Update Database**: Updates the `services.user_id` column with the assigned user ID

## Running as a Background Service

### Quick Start Scripts

**Linux/Mac:**
```bash
# Make scripts executable (first time only)
chmod +x scripts/start-auto-linker.sh scripts/stop-auto-linker.sh

# Start in background
./scripts/start-auto-linker.sh

# Stop
./scripts/stop-auto-linker.sh

# View logs
tail -f logs/auto-linker.log
```

**Windows (PowerShell):**
```powershell
# Start in background
.\scripts\start-auto-linker.ps1

# Stop
.\scripts\stop-auto-linker.ps1

# View logs
Get-Content logs\auto-linker.log -Wait
```

### Using PM2 (Recommended for Production)

```bash
# Install PM2 globally
npm install -g pm2

# Start the auto-linker
pm2 start scripts/auto-link-orphaned-services.ts --interpreter tsx --name auto-linker

# View logs
pm2 logs auto-linker

# Stop the service
pm2 stop auto-linker

# Restart the service
pm2 restart auto-linker
```

### Using nohup (Linux/Mac)

```bash
nohup npx tsx scripts/auto-link-orphaned-services.ts > auto-linker.log 2>&1 &
```

### Using Windows Task Scheduler

Create a scheduled task that runs:
```
npx tsx scripts/auto-link-orphaned-services.ts
```

## Monitoring

The script outputs logs to the console with timestamps:
- `[timestamp] Checking for orphaned services...`
- `✅ Linked X service(s)`
- `⚠️ X error(s)`
- `ℹ️ No orphaned services found`

## Stopping the Script

- Press `Ctrl+C` to stop gracefully
- The script will finish processing the current batch before stopping
- On Windows, you can also use `Ctrl+Break`

## Notes

- The script only assigns users who don't already have services
- If there are more orphaned services than available users, it will cycle through users
- The script is idempotent - safe to run multiple times
- Services are linked in the order they're found (by ID)

