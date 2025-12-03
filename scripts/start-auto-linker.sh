#!/bin/bash

# Start Auto-Linker for Orphaned Services in the background
# This script runs the auto-linker as a background process

echo "🚀 Starting Auto-Linker in background..."
echo "📝 Logs will be written to: logs/auto-linker.log"

# Create logs directory if it doesn't exist
mkdir -p logs

# Start the process in background and redirect output to log file
npx tsx scripts/auto-link-orphaned-services.ts > logs/auto-linker.log 2>&1 &

# Get the process ID
PID=$!

# Save PID to file for easy stopping
echo $PID > logs/auto-linker.pid

echo "✅ Auto-Linker started with PID: $PID"
echo "📋 To stop: kill \$(cat logs/auto-linker.pid)"
echo "📋 To view logs: tail -f logs/auto-linker.log"

