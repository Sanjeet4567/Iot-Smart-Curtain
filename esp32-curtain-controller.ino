/**
 * Smart Curtain ESP32 Controller
 * 
 * This code controls a 180-degree servo motor based on MQTT commands
 * from the Smart Curtain IoT web application.
 * 
 * Hardware:
 * - ESP32 development board
 * - 180-degree servo motor (e.g., SG90, MG996R)
 * - External power supply for servo (recommended for larger servos)
 * 
 * Wiring:
 * - Servo Signal → GPIO 18
 * - Servo VCC → 5V (or external power supply)
 * - Servo GND → GND (common ground with ESP32)
 * 
 * Note: For larger servos (like MG996R), use external 5-6V power supply
 * to avoid overloading the ESP32. Connect grounds together.
 * 
 * Required Libraries:
 * - WiFi (built-in)
 * - PubSubClient
 * - ESP32Servo (install via Library Manager)
 * - ArduinoJson
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h>

// ==================== CONFIGURATION ====================

// WiFi credentials
// const char* WIFI_SSID = "nitp";
// const char* WIFI_PASSWORD = "Admin#2024";
const char* WIFI_SSID = "dlink";

// MQTT Broker configuration
const char* MQTT_SERVER = "55813eb8422a4b109a34324aa3824e5d.s1.eu.hivemq.cloud";
const int MQTT_PORT = 8883;

// MQTT Authentication (leave empty if not required)
const char* MQTT_USERNAME = "nodered";  // Set your MQTT username here
const char* MQTT_PASSWORD = "nodered@5A";  // Set your MQTT password here

// Curtain UUID - MUST match the UUID in the web app
const char* CURTAIN_UUID = "curtain-001";

// Servo motor configuration
#define SERVO_PIN 13              // GPIO pin connected to servo signal
const int SERVO_MIN_ANGLE = 0;    // Minimum angle (closed position)
const int SERVO_MAX_ANGLE = 180;  // Maximum angle (open position)
const int SERVO_SPEED = 15;       // Degrees per step (lower = smoother but slower)
const int SERVO_DELAY = 20;       // Delay between steps in milliseconds

// ==================== GLOBAL VARIABLES ====================

char command_topic[50];
char status_topic[50];

WiFiClientSecure espClient;
PubSubClient mqttClient(espClient);
Servo curtainServo;

int currentPosition = 0;        // Current position in percentage (0-100)
int targetPosition = 0;         // Target position in percentage (0-100)
int lastReportedPosition = -1;  // Last reported position to avoid duplicate publishes

// ==================== SETUP ====================

void setup() {
  Serial.begin(115200);
  Serial.println("\n\n");
  Serial.println("=================================");
  Serial.println("Smart Curtain ESP32 Controller");
  Serial.println("=================================");
  
  // Initialize MQTT topics
  sprintf(command_topic, "/curtain/%s", CURTAIN_UUID);
  sprintf(status_topic, "/curtain/%s/status", CURTAIN_UUID);
  
  Serial.printf("Curtain UUID: %s\n", CURTAIN_UUID);
  Serial.printf("Command Topic: %s\n", command_topic);
  Serial.printf("Status Topic: %s\n", status_topic);
  
  // Initialize servo motor
  curtainServo.attach(SERVO_PIN);
  
  // Set initial position to closed (0 degrees)
  int initialAngle = map(0, 0, 100, SERVO_MIN_ANGLE, SERVO_MAX_ANGLE);
  curtainServo.write(initialAngle);
  currentPosition = 0;
  targetPosition = 0;
  
  Serial.printf("Servo attached to pin %d\n", SERVO_PIN);
  Serial.printf("Initial position: 0%% (%d degrees)\n", initialAngle);
  
  // Connect to WiFi
  connectWiFi();
  
  // Setup TLS for secure MQTT connection
  espClient.setInsecure(); // Skip certificate verification for HiveMQ Cloud
  
  // Setup MQTT
  mqttClient.setServer(MQTT_SERVER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
  
  Serial.println("Setup complete!");
}

// ==================== WIFI CONNECTION ====================

void connectWiFi() {
  Serial.printf("Connecting to WiFi: %s ", WIFI_SSID);
//   WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  WiFi.begin(WIFI_SSID);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(" Connected!");
    Serial.printf("IP Address: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println(" Failed!");
    Serial.println("Please check your WiFi credentials and restart");
  }
}

// ==================== MQTT CONNECTION ====================

void connectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Connecting to MQTT broker...");
    
    String clientId = "ESP32-SmartCurtain-" + String(CURTAIN_UUID);
    
    // Connect with or without authentication
    bool connected = false;
    if (strlen(MQTT_USERNAME) > 0 && strlen(MQTT_PASSWORD) > 0) {
      // Connect with authentication
      connected = mqttClient.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD);
      Serial.print(" (with auth)");
    } else {
      // Connect without authentication
      connected = mqttClient.connect(clientId.c_str());
    }
    
    if (connected) {
      Serial.println(" Connected!");
      
      // Subscribe to command topic
      if (mqttClient.subscribe(command_topic)) {
        Serial.printf("Subscribed to: %s\n", command_topic);
      } else {
        Serial.println("Failed to subscribe!");
      }
      
      // Publish initial status
      publishStatus();
      
    } else {
      Serial.printf(" Failed! (rc=%d) Retrying in 5s\n", mqttClient.state());
      delay(5000);
    }
  }
}

// ==================== MQTT CALLBACK ====================

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  Serial.printf("\n[MQTT] Message received on topic: %s\n", topic);
  
  // Convert payload to string
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.printf("[MQTT] Payload: %s\n", message.c_str());
  
  // Parse JSON message
  StaticJsonDocument<200> doc;
  DeserializationError error = deserializeJson(doc, message);
  
  if (error) {
    Serial.printf("[ERROR] Failed to parse JSON: %s\n", error.c_str());
    return;
  }
  
  // Extract position from JSON
  if (doc.containsKey("position")) {
    int newTargetPosition = doc["position"];
    
    // Validate position (0-100%)
    if (newTargetPosition < 0) newTargetPosition = 0;
    if (newTargetPosition > 100) newTargetPosition = 100;
    
    targetPosition = newTargetPosition;
    
    Serial.printf("[SERVO] Target position set: %d%%\n", targetPosition);
  } else {
    Serial.println("[ERROR] No 'position' field in JSON");
  }
}

// ==================== PUBLISH STATUS ====================

void publishStatus() {
  // Only publish if position has changed
  if (currentPosition == lastReportedPosition) {
    return;
  }
  
  // Create JSON message
  StaticJsonDocument<200> doc;
  doc["position"] = currentPosition;
  
  char buffer[200];
  serializeJson(doc, buffer);
  
  // Publish to MQTT
  if (mqttClient.publish(status_topic, buffer, true)) {
    Serial.printf("[MQTT] Published status: %d%%\n", currentPosition);
    lastReportedPosition = currentPosition;
  } else {
    Serial.println("[ERROR] Failed to publish status");
  }
}

// ==================== MOVE SERVO ====================

void moveServoToTarget() {
  if (currentPosition == targetPosition) {
    return; // Already at target position
  }
  
  // Determine direction
  int direction = (targetPosition > currentPosition) ? 1 : -1;
  
  // Move servo gradually towards target
  while (currentPosition != targetPosition) {
    currentPosition += direction;
    
    // Convert percentage to angle (0-100% maps to SERVO_MIN_ANGLE to SERVO_MAX_ANGLE)
    int angle = map(currentPosition, 0, 100, SERVO_MIN_ANGLE, SERVO_MAX_ANGLE);
    curtainServo.write(angle);
    
    Serial.printf("[SERVO] Moving: %d%% (%d degrees)\n", currentPosition, angle);
    
    delay(SERVO_DELAY);
    
    // Allow MQTT to process messages
    mqttClient.loop();
  }
  
  // Publish final position
  publishStatus();
  Serial.printf("[SERVO] Reached target: %d%%\n", currentPosition);
}

// ==================== MAIN LOOP ====================

void loop() {
  // Ensure WiFi is connected
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Connection lost! Reconnecting...");
    connectWiFi();
  }
  
  // Ensure MQTT is connected
  if (!mqttClient.connected()) {
    connectMQTT();
  }
  
  // Process MQTT messages
  mqttClient.loop();
  
  // Move servo to target position
  moveServoToTarget();
  
  // Small delay to prevent watchdog issues
  delay(10);
}

// ==================== HELPER FUNCTIONS ====================

// Optional: Reset position to 0 (useful for calibration)
void resetPosition() {
  targetPosition = 0;
  currentPosition = 0;
  int angle = map(0, 0, 100, SERVO_MIN_ANGLE, SERVO_MAX_ANGLE);
  curtainServo.write(angle);
  publishStatus();
  Serial.println("[SERVO] Position reset to 0");
}

// Optional: Emergency stop (keeps current position)
void emergencyStop() {
  targetPosition = currentPosition;
  Serial.println("[SERVO] Emergency stop at current position!");
}

// Optional: Test servo movement
void testServo() {
  Serial.println("[TEST] Starting servo test...");
  
  // Move to closed (0%)
  Serial.println("[TEST] Moving to 0% (closed)");
  targetPosition = 0;
  moveServoToTarget();
  delay(1000);
  
  // Move to half-open (50%)
  Serial.println("[TEST] Moving to 50% (half-open)");
  targetPosition = 50;
  moveServoToTarget();
  delay(1000);
  
  // Move to fully open (100%)
  Serial.println("[TEST] Moving to 100% (fully open)");
  targetPosition = 100;
  moveServoToTarget();
  delay(1000);
  
  // Return to closed
  Serial.println("[TEST] Returning to 0% (closed)");
  targetPosition = 0;
  moveServoToTarget();
  
  Serial.println("[TEST] Servo test complete!");
}
