# Smart Curtain IoT - Quick Setup Guide

This guide will help you get the Smart Curtain IoT application up and running quickly.

## 🚀 Quick Start (5 Minutes)

### Step 1: Environment Setup

```bash
# Copy environment template
cp .env.example .env.local

# Generate a secure secret
openssl rand -base64 32
# Copy the output and paste it as NEXTAUTH_SECRET in .env.local
```

### Step 2: Start MongoDB

**Option A: Local MongoDB**
```bash
mongod
```

**Option B: MongoDB Atlas (Cloud)**
1. Create a free account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a cluster and get your connection string
3. Update `MONGODB_URI` in `.env.local`

### Step 3: Install & Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Or use the quick start script:
```bash
./start.sh
```

### Step 4: Create Your Account

1. Open http://localhost:3000
2. Click "Sign up" and create an account
3. Log in with your credentials

### Step 5: Add Your First Curtain

1. Click "Add Curtain"
2. Enter a name (e.g., "Living Room")
3. Enter a UUID (e.g., "curtain-001")
4. Click "Add Curtain"

## 🔌 ESP32 Hardware Setup

### What You Need

- ESP32 development board
- 28BYJ-48 stepper motor
- ULN2003 driver board
- USB cable for ESP32
- Power supply (5V) for motor
- Jumper wires

### Wiring Diagram

```
ESP32          ULN2003 Driver
GPIO 12   →    IN1
GPIO 14   →    IN2
GPIO 27   →    IN3
GPIO 26   →    IN4
GND       →    GND

External 5V → Driver VCC
External GND → Driver GND
```

### Arduino IDE Setup

1. **Install Arduino IDE**
   - Download from [arduino.cc](https://www.arduino.cc/en/software)

2. **Add ESP32 Board Support**
   - File → Preferences
   - Add to "Additional Board Manager URLs":
     ```
     https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
     ```
   - Tools → Board → Boards Manager
   - Search "ESP32" and install

3. **Install Required Libraries**
   - Sketch → Include Library → Manage Libraries
   - Install these libraries:
     - `PubSubClient` by Nick O'Leary
     - `AccelStepper` by Mike McCauley
     - `ArduinoJson` by Benoit Blanchon

4. **Upload the Code**
   - Open `esp32-curtain-controller.ino`
   - Update WiFi credentials:
     ```cpp
     const char* WIFI_SSID = "YourWiFiName";
     const char* WIFI_PASSWORD = "YourWiFiPassword";
     ```
   - Update curtain UUID (must match web app):
     ```cpp
     const char* CURTAIN_UUID = "curtain-001";
     ```
   - Select: Tools → Board → ESP32 Dev Module
   - Select: Tools → Port → (your ESP32 port)
   - Click Upload (→)

5. **Test the Hardware**
   - Open Serial Monitor (Tools → Serial Monitor, 115200 baud)
   - You should see connection messages
   - In the web app, move the slider and watch the motor respond!

## 📱 Using the Application

### Dashboard Features

- **View all curtains**: See all your registered curtains at a glance
- **Quick status**: Current position and last update time
- **Add curtains**: Click "Add Curtain" button
- **Control curtains**: Click any curtain card to open controls

### Curtain Control Dialog

- **Position Slider**: Drag to set position (0-100%)
- **Quick Buttons**:
  - Close (0%)
  - 50% (half open)
  - Open (100%)
- **Apply Position**: Send command to ESP32 via MQTT

### Scheduling

1. Open any curtain's control dialog
2. Click "Add Schedule" in the Schedules section
3. Fill in the form:
   - **Name**: "Morning Open", "Evening Close", etc.
   - **Time**: 24-hour format (e.g., 08:00)
   - **Position**: Target percentage (0-100)
   - **Days**: Select which days to run
4. Click "Add Schedule"
5. Toggle schedules on/off as needed

### Schedule Examples

**Morning Routine**:
- Name: "Morning Light"
- Time: 07:00
- Position: 100% (fully open)
- Days: Mon-Fri

**Evening Privacy**:
- Name: "Evening Close"
- Time: 18:00
- Position: 0% (closed)
- Days: Every day

**Weekend Sleep-in**:
- Name: "Weekend Late Open"
- Time: 09:00
- Position: 50% (half open)
- Days: Sat, Sun

## 🔧 Troubleshooting

### "MongoDB connection failed"

**Solution**:
```bash
# Check if MongoDB is running
ps aux | grep mongod

# Start MongoDB
mongod

# Or use MongoDB Atlas (cloud)
```

### "MQTT connection failed" on ESP32

**Checklist**:
- [ ] WiFi credentials are correct
- [ ] ESP32 can access the internet
- [ ] MQTT broker URL is correct
- [ ] Try public broker: `broker.hivemq.com`

**Test MQTT**:
- Download [MQTT Explorer](http://mqtt-explorer.com/)
- Connect to `broker.hivemq.com:1883`
- Subscribe to `/curtain/#`
- You should see messages when using the app

### "Curtain not responding"

**Checklist**:
- [ ] ESP32 is powered on
- [ ] Serial monitor shows "Connected to MQTT"
- [ ] UUID matches between app and ESP32
- [ ] Stepper motor is properly wired
- [ ] Motor has external power supply (not from ESP32)

### "Schedule not executing"

**Solution**:
```bash
# Start the scheduler manually
curl -X POST http://localhost:3000/api/scheduler \
  -H "Content-Type: application/json" \
  -d '{"action": "start"}'
```

**Checklist**:
- [ ] Schedule is enabled (toggle is on)
- [ ] Time format is correct (HH:mm)
- [ ] Server time is correct
- [ ] Days of week are selected

## 🌐 Production Deployment

### Deploy to Vercel

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin YOUR_GITHUB_REPO
   git push -u origin main
   ```

2. **Deploy on Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Add environment variables:
     - `MONGODB_URI` → Your MongoDB Atlas connection string
     - `NEXTAUTH_URL` → Your Vercel URL
     - `NEXTAUTH_SECRET` → Generate with `openssl rand -base64 32`
     - `MQTT_BROKER_URL` → Your MQTT broker URL
   - Click "Deploy"

3. **Update ESP32**:
   - Update MQTT broker if using a custom one
   - Re-upload the code to ESP32

### Use MongoDB Atlas

1. Create free account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a cluster
3. Database Access → Add User
4. Network Access → Add IP (0.0.0.0/0 for testing)
5. Get connection string and update `MONGODB_URI`

## 📊 System Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────┐
│   Browser   │ ◄─────► │   Next.js    │ ◄─────► │ MongoDB │
│  (React UI) │  HTTP   │  API Server  │         └─────────┘
└─────────────┘         └──────┬───────┘
                               │ MQTT
                               │
                        ┌──────▼──────┐
                        │ MQTT Broker │
                        └──────┬──────┘
                               │ MQTT
                               │
                        ┌──────▼──────┐
                        │    ESP32    │
                        │  (Stepper   │
                        │   Motor)    │
                        └─────────────┘
```

**Data Flow**:
1. User adjusts slider in browser
2. React sends HTTP request to Next.js API
3. API publishes MQTT message to broker
4. ESP32 receives message and moves motor
5. ESP32 publishes status back
6. Database stores position

## 🎯 Next Steps

### Enhance Your Setup

- [ ] Add multiple curtains
- [ ] Create morning/evening routines
- [ ] Set up weekend schedules
- [ ] Monitor curtain status in real-time
- [ ] Add more ESP32 devices

### Advanced Features (DIY)

- Add manual override buttons on ESP32
- Add position sensors for feedback
- Create scenes (multiple curtains)
- Voice control integration (Alexa/Google Home)
- Sunrise/sunset automation
- Weather-based automation

## 📞 Support

- 📖 Read the full [README.md](README.md)
- 🐛 Found a bug? Open an issue
- 💡 Feature request? Let us know!

## 🎉 You're All Set!

Your smart curtain system is ready to use. Enjoy automated curtain control! 🎊
