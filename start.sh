#!/bin/bash

echo "🎯 Smart Curtain IoT - Quick Start Script"
echo "=========================================="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local file..."
    cp .env.example .env.local
    
    # Generate a secure NEXTAUTH_SECRET
    if command -v openssl &> /dev/null; then
        SECRET=$(openssl rand -base64 32)
        # Update the .env.local file with the generated secret
        sed -i.bak "s/your-secret-key-here-please-change-this-in-production/$SECRET/" .env.local
        rm .env.local.bak 2>/dev/null
        echo "✅ Generated secure NEXTAUTH_SECRET"
    else
        echo "⚠️  Please manually set NEXTAUTH_SECRET in .env.local"
    fi
    
    echo "✅ Created .env.local file"
    echo ""
    echo "📝 Please update the following in .env.local:"
    echo "   - MONGODB_URI (if not using localhost)"
    echo "   - MQTT_BROKER_URL (if using a custom broker)"
    echo ""
else
    echo "✅ .env.local already exists"
fi

# Check if MongoDB is running
echo ""
echo "🔍 Checking MongoDB..."
if pgrep -x "mongod" > /dev/null; then
    echo "✅ MongoDB is running"
else
    echo "⚠️  MongoDB is not running"
    echo "   Start it with: mongod"
    echo "   Or use MongoDB Atlas (update MONGODB_URI in .env.local)"
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo ""
    echo "📦 Installing dependencies..."
    npm install
    echo "✅ Dependencies installed"
else
    echo "✅ Dependencies already installed"
fi

echo ""
echo "🚀 Starting development server..."
echo ""
echo "📱 Access the application at: http://localhost:3000"
echo "📖 Read the README.md for more information"
echo ""
echo "Quick Tips:"
echo "  1. Register a new account at /register"
echo "  2. Add a curtain with a unique UUID"
echo "  3. Control curtain position with slider"
echo "  4. Create schedules for automatic control"
echo ""

npm run dev
