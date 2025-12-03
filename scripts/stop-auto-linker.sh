#!/bin/bash

# Stop Auto-Linker for Orphaned Services

if [ -f logs/auto-linker.pid ]; then
    PID=$(cat logs/auto-linker.pid)
    if ps -p $PID > /dev/null 2>&1; then
        echo "🛑 Stopping Auto-Linker (PID: $PID)..."
        kill $PID
        rm logs/auto-linker.pid
        echo "✅ Auto-Linker stopped"
    else
        echo "⚠️  Process not found (may have already stopped)"
        rm logs/auto-linker.pid
    fi
else
    echo "⚠️  PID file not found. Auto-Linker may not be running."
fi

