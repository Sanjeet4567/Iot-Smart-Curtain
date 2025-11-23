# Smart Curtain IoT ApplicationThis is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).



A full-stack IoT application for controlling smart curtains remotely. Built with Next.js, MongoDB, MQTT, and NextAuth.## Getting Started



## FeaturesFirst, run the development server:



- 🔐 **User Authentication**: Email/password authentication using NextAuth```bash

- 🎛️ **Curtain Management**: Add, control, and delete smart curtainsnpm run dev

- 📊 **Real-time Position Control**: Control curtain position (0-100%) with a slider# or

- ⏰ **Schedule Management**: Create time-based schedules for automatic curtain controlyarn dev

- 📡 **MQTT Integration**: Real-time communication with ESP32 devices# or

- 📱 **Responsive Design**: Works on desktop and mobile devicespnpm dev

# or

## Tech Stackbun dev

```

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS

- **Backend**: Next.js API RoutesOpen [http://localhost:3000](http://localhost:3000) with your browser to see the result.

- **Database**: MongoDB with Mongoose

- **Authentication**: NextAuth.jsYou can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

- **IoT Communication**: MQTT

- **Validation**: ZodThis project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

- **Date Management**: date-fns

## Learn More

## Prerequisites

To learn more about Next.js, take a look at the following resources:

- Node.js 18+ installed

- MongoDB installed and running (or MongoDB Atlas account)- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.

- MQTT Broker (HiveMQ public broker is configured by default)- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

- ESP32 with stepper motor (for hardware)

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Installation

## Deploy on Vercel

1. **Clone the repository** (if not already done)

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

2. **Install dependencies**:

   ```bashCheck out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

   npm install
   ```

3. **Set up environment variables**:
   
   Copy the `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

   Update the `.env.local` file with your configuration:
   ```env
   # MongoDB Connection
   MONGODB_URI=mongodb://localhost:27017/smart-curtain

   # NextAuth Configuration
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-key-here-generate-with-openssl-rand-base64-32

   # MQTT Configuration
   MQTT_BROKER_URL=mqtt://broker.hivemq.com:1883
   ```

   To generate a secure `NEXTAUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```

4. **Start MongoDB** (if running locally):
   ```bash
   mongod
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```

6. **Open the application**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### 1. Create an Account

1. Navigate to the register page
2. Enter your name, email, and password
3. Click "Sign Up"

### 2. Add a Curtain

1. Log in to your account
2. Click "Add Curtain" button
3. Enter a name for your curtain (e.g., "Living Room Curtain")
4. Enter the UUID that matches your ESP32 device (e.g., "curtain-001")
5. Click "Add Curtain"

### 3. Control a Curtain

1. Click on a curtain card from the dashboard
2. Use the slider to set the desired position (0-100%)
3. Use quick buttons: "Close" (0%), "50%", "Open" (100%)
4. Click "Apply Position" to send the command via MQTT

### 4. Schedule Curtain Movements

1. Open the curtain control dialog
2. Click "Add Schedule" in the Schedules section
3. Enter schedule details:
   - **Name**: e.g., "Morning Open"
   - **Time**: Select time (e.g., 08:00)
   - **Position**: Set desired position (0-100%)
   - **Days of Week**: Select which days to run
4. Click "Add Schedule"
5. Toggle schedules on/off using the switch
6. Delete schedules using the trash icon

## MQTT Topics

The application uses the following MQTT topic structure:

- **Command Topic**: `/curtain/{uuid}` - App sends position commands to ESP32
- **Status Topic**: `/curtain/{uuid}/status` - ESP32 sends position updates to app

### Message Format

**Command (App → ESP32)**:
```json
{
  "position": 75
}
```

**Status (ESP32 → App)**:
```json
{
  "position": 75
}
```

## ESP32 Setup (Hardware)

### Hardware Requirements

- ESP32 development board
- Stepper motor (e.g., 28BYJ-48 with ULN2003 driver)
- Power supply for stepper motor
- Jumper wires

### Wiring

Connect the stepper motor driver to ESP32:
- IN1 → GPIO 12
- IN2 → GPIO 14
- IN3 → GPIO 27
- IN4 → GPIO 26
- VCC → 5V
- GND → GND

### Arduino Code

Install required libraries in Arduino IDE:
- WiFi (built-in)
- PubSubClient
- AccelStepper
- ArduinoJson

Example ESP32 code:

```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <AccelStepper.h>
#include <ArduinoJson.h>

// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// MQTT Broker
const char* mqtt_server = "broker.hivemq.com";
const int mqtt_port = 1883;

// Curtain UUID (must match the UUID in the web app)
const char* curtain_uuid = "curtain-001";

// MQTT Topics
char command_topic[50];
char status_topic[50];

WiFiClient espClient;
PubSubClient client(espClient);
AccelStepper stepper(AccelStepper::FULL4WIRE, 12, 14, 27, 26);

int currentPosition = 0;
const int MAX_STEPS = 2048; // Adjust based on your setup

void setup() {
  Serial.begin(115200);
  
  sprintf(command_topic, "/curtain/%s", curtain_uuid);
  sprintf(status_topic, "/curtain/%s/status", curtain_uuid);
  
  stepper.setMaxSpeed(1000);
  stepper.setAcceleration(500);
  
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void setup_wifi() {
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
}

void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  StaticJsonDocument<200> doc;
  DeserializationError error = deserializeJson(doc, message);
  
  if (!error) {
    int targetPosition = doc["position"];
    long targetSteps = map(targetPosition, 0, 100, 0, MAX_STEPS);
    stepper.moveTo(targetSteps);
    Serial.printf("Moving to position: %d%%\n", targetPosition);
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT...");
    String clientId = "ESP32-" + String(curtain_uuid);
    
    if (client.connect(clientId.c_str())) {
      Serial.println("connected");
      client.subscribe(command_topic);
    } else {
      delay(5000);
    }
  }
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
  
  if (stepper.distanceToGo() != 0) {
    stepper.run();
  } else if (stepper.currentPosition() != currentPosition) {
    currentPosition = stepper.currentPosition();
    int percentage = map(currentPosition, 0, MAX_STEPS, 0, 100);
    
    StaticJsonDocument<200> doc;
    doc["position"] = percentage;
    
    char buffer[200];
    serializeJson(doc, buffer);
    client.publish(status_topic, buffer);
    
    Serial.printf("Position update: %d%%\n", percentage);
  }
}
```

## API Endpoints

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/auth/[...nextauth]` - NextAuth endpoints (login, logout)

### Curtains
- `GET /api/curtains` - Get all curtains for logged-in user
- `POST /api/curtains` - Add a new curtain
- `PATCH /api/curtains/[id]` - Update curtain position (publishes to MQTT)
- `DELETE /api/curtains/[id]` - Delete a curtain

### Schedules
- `GET /api/schedules?curtainId={id}` - Get schedules for a curtain
- `POST /api/schedules` - Create a new schedule
- `PATCH /api/schedules/[id]` - Update a schedule
- `DELETE /api/schedules/[id]` - Delete a schedule

### Scheduler
- `POST /api/scheduler` - Control schedule executor (start/stop)

## Project Structure

```
smart-curtain-iot/
├── src/
│   ├── app/
│   │   ├── api/                      # API routes
│   │   ├── components/               # Shared components
│   │   ├── dashboard/                # Dashboard page & components
│   │   ├── login/                    # Login page
│   │   ├── register/                 # Register page
│   │   └── ...
│   └── lib/                          # Utilities
│       ├── auth.ts                   # NextAuth configuration
│       ├── models.ts                 # MongoDB models
│       ├── mongodb.ts                # MongoDB connection
│       ├── mqtt.ts                   # MQTT client
│       └── scheduler.ts              # Schedule executor
├── types/                            # TypeScript type definitions
├── .env.local                        # Environment variables (create this)
├── .env.example                      # Environment variables template
├── package.json
└── README.md
```

## Scheduling System

The scheduling system automatically executes curtain position changes at specified times:

- Checks schedules every 30 seconds
- Executes schedules that match current time and day of week
- Publishes MQTT commands to ESP32 devices
- Updates curtain positions in the database

The scheduler starts automatically in production. In development, manually start it:

```bash
curl -X POST http://localhost:3000/api/scheduler \
  -H "Content-Type: application/json" \
  -d '{"action": "start"}'
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongod`
- Check `MONGODB_URI` in `.env.local`
- For MongoDB Atlas, whitelist your IP

### MQTT Connection Issues
- Test broker with MQTT Explorer or similar tool
- Verify ESP32 connects to the same broker
- Check firewall settings

### Authentication Issues
- Clear browser cookies/localStorage
- Regenerate `NEXTAUTH_SECRET`
- Check MongoDB user collection

### Schedules Not Executing
- Check server logs for errors
- Verify time format is HH:mm (e.g., "08:00")
- Ensure scheduler is running
- Check system time on server

## Production Deployment

### Deploy to Vercel

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `MONGODB_URI`
   - `NEXTAUTH_URL`
   - `NEXTAUTH_SECRET`
   - `MQTT_BROKER_URL`
4. Deploy

### Production Considerations

- Use MongoDB Atlas for database
- Use secure MQTT broker with TLS/authentication
- Set strong `NEXTAUTH_SECRET`
- Consider using serverless cron for schedules (Vercel Cron Jobs)
- Enable rate limiting on API routes
- Add monitoring and logging

## License

MIT

## Author

Built for IoT smart curtain control with ESP32
