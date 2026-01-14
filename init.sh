#!/bin/bash
# ASCII Dungeon - Environment Setup & Verification
# Run this at the start of each session

set -e

echo "=== ASCII Dungeon: Environment Setup ==="

# Navigate to project directory
cd "$(dirname "$0")"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is required but not installed"
    exit 1
fi
echo "✓ Node.js $(node --version)"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is required but not installed"
    exit 1
fi
echo "✓ npm $(npm --version)"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi
echo "✓ Dependencies installed"

# TypeScript check
if [ -f "tsconfig.json" ]; then
    echo "Running TypeScript check..."
    npx tsc --noEmit || { echo "⚠ TypeScript errors found"; }
fi

# Run tests if they exist
if [ -f "package.json" ] && grep -q '"test"' package.json; then
    echo "Running tests..."
    npm test || { echo "⚠ Some tests failed"; }
fi

# Basic integration test - try to run a game step
if [ -f "src/index.ts" ]; then
    echo "Checking if game can start..."
    npx ts-node src/index.ts --check 2>/dev/null || echo "⚠ Game not yet runnable (expected early in development)"
fi

echo ""
echo "=== Environment Ready ==="
echo "Project: ASCII Dungeon (Agent-Played)"
echo "Directory: $(pwd)"
echo ""
echo "Next steps:"
echo "  - Check progress.md for current state"
echo "  - Check features.json for incomplete features"
echo "  - Run: npx ts-node src/index.ts (when game is ready)"
echo ""
