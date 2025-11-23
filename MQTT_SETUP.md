# MQTT Broker Configuration Guide

This guide explains how to configure MQTT authentication for your smart curtain system.

## Overview

MQTT (Message Queuing Telemetry Transport) is used for real-time communication between your web application and ESP32 devices. For security, especially in production, you should use an MQTT broker with authentication.

## Environment Variables

The application now supports MQTT authentication via environment variables in `.env.local`:

```env
# MQTT Configuration
MQTT_BROKER_URL=mqtt://broker.hivemq.com:1883
MQTT_USERNAME=your_mqtt_username
MQTT_PASSWORD=your_mqtt_password
```

### No Authentication (Public Brokers)

For testing, you can use public brokers without authentication:

```env
MQTT_BROKER_URL=mqtt://broker.hivemq.com:1883
MQTT_USERNAME=
MQTT_PASSWORD=
```

**Public Brokers** (Free, no authentication):
- `mqtt://broker.hivemq.com:1883` (HiveMQ)
- `mqtt://test.mosquitto.org:1883` (Eclipse Mosquitto)
- `mqtt://broker.emqx.io:1883` (EMQX)

⚠️ **Warning**: Public brokers are not secure and should only be used for testing!

### With Authentication (Recommended for Production)

For production, use a private broker with authentication:

```env
MQTT_BROKER_URL=mqtt://your-broker.com:1883
MQTT_USERNAME=your_username
MQTT_PASSWORD=your_secure_password
```

For secure TLS/SSL connections:

```env
MQTT_BROKER_URL=mqtts://your-broker.com:8883
MQTT_USERNAME=your_username
MQTT_PASSWORD=your_secure_password
```

## MQTT Broker Options

### Option 1: HiveMQ Cloud (Recommended)

**Free tier with authentication**

1. Sign up at [hivemq.com/cloud](https://www.hivemq.com/mqtt-cloud-broker/)
2. Create a free cluster
3. Create credentials (username/password)
4. Get your broker URL
5. Update `.env.local`:

```env
MQTT_BROKER_URL=your-cluster-url:8883
MQTT_USERNAME=your_username
MQTT_PASSWORD=your_password
```

**Pricing**: Free tier includes 100 connections

### Option 2: CloudMQTT (by 84codes)

1. Sign up at [cloudmqtt.com](https://www.cloudmqtt.com/)
2. Create an instance
3. Get connection details
4. Update `.env.local` with provided credentials

**Pricing**: Free tier includes 5 connections

### Option 3: AWS IoT Core

1. Set up AWS IoT Core
2. Create a thing and certificates
3. Configure with X.509 certificates
4. More complex but highly scalable

**Pricing**: Free tier for 12 months

### Option 4: Self-Hosted Mosquitto

**Install Mosquitto on your server**:

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install mosquitto mosquitto-clients

# Start service
sudo systemctl start mosquitto
sudo systemctl enable mosquitto
```

**Configure authentication**:

```bash
# Create password file
sudo mosquitto_passwd -c /etc/mosquitto/passwd username

# Edit config
sudo nano /etc/mosquitto/mosquitto.conf
```

Add:
```
allow_anonymous false
password_file /etc/mosquitto/passwd
listener 1883
```

```bash
# Restart
sudo systemctl restart mosquitto
```

**Configure `.env.local`**:
```env
MQTT_BROKER_URL=mqtt://your-server-ip:1883
MQTT_USERNAME=username
MQTT_PASSWORD=password
```

## ESP32 Configuration

Update the ESP32 code with matching credentials:

```cpp
// MQTT Broker configuration
const char* MQTT_SERVER = "your-broker.com";  // or IP address
const int MQTT_PORT = 1883;                    // or 8883 for TLS

// MQTT Authentication
const char* MQTT_USERNAME = "your_username";
const char* MQTT_PASSWORD = "your_password";
```

For public brokers (no auth):
```cpp
const char* MQTT_USERNAME = "";
const char* MQTT_PASSWORD = "";
```

## Testing Your MQTT Connection

### Using MQTT Explorer (GUI Tool)

1. Download [MQTT Explorer](http://mqtt-explorer.com/)
2. Create a new connection:
   - **Name**: Smart Curtain Test
   - **Host**: Your broker URL
   - **Port**: 1883 (or 8883 for TLS)
   - **Username**: Your username (if required)
   - **Password**: Your password (if required)
3. Connect and subscribe to `/curtain/#`
4. Test by sending commands from your web app

### Using mosquitto_sub (Command Line)

```bash
# Install mosquitto clients
sudo apt-get install mosquitto-clients

# Subscribe to topics (without auth)
mosquitto_sub -h broker.hivemq.com -t "/curtain/#"

# Subscribe with authentication
mosquitto_sub -h your-broker.com -u username -P password -t "/curtain/#"
```

### Using mosquitto_pub (Send Test Message)

```bash
# Without authentication
mosquitto_pub -h broker.hivemq.com -t "/curtain/curtain-001" -m '{"position":50}'

# With authentication
mosquitto_pub -h your-broker.com -u username -P password -t "/curtain/curtain-001" -m '{"position":50}'
```

## Security Best Practices

### 1. Always Use Authentication in Production

Never use public brokers or anonymous access in production.

### 2. Use TLS/SSL Encryption

```env
MQTT_BROKER_URL=mqtts://your-broker.com:8883  # Note: mqtts, not mqtt
```

### 3. Strong Passwords

Generate secure passwords:
```bash
openssl rand -base64 32
```

### 4. Unique Client IDs

The application automatically generates unique client IDs to prevent conflicts.

### 5. Topic Access Control

Configure your MQTT broker to restrict topic access:
- Users can only publish/subscribe to their own curtain topics
- Use ACL (Access Control Lists) in Mosquitto

Example ACL (`/etc/mosquitto/acl`):
```
user user1
topic write /curtain/user1/#
topic read /curtain/user1/#

user user2
topic write /curtain/user2/#
topic read /curtain/user2/#
```

### 6. Firewall Configuration

Only allow MQTT ports from trusted IPs:
```bash
# UFW example
sudo ufw allow from YOUR_IP to any port 1883
sudo ufw allow from YOUR_IP to any port 8883
```

## Troubleshooting MQTT Issues

### "Connection Refused" Error

**Possible causes**:
- Incorrect broker URL or port
- Firewall blocking connection
- Broker is down

**Solutions**:
- Verify broker URL and port
- Check firewall rules
- Test with MQTT Explorer

### "Not Authorized" Error

**Possible causes**:
- Incorrect username or password
- User doesn't have permission for topic

**Solutions**:
- Verify credentials in `.env.local`
- Check broker user permissions
- Verify ESP32 has same credentials

### "Connection Timeout"

**Possible causes**:
- Network issues
- Broker unreachable
- Wrong port

**Solutions**:
- Check internet connection
- Ping broker server
- Try different port (1883 vs 8883)

### ESP32 Can't Connect

**Checklist**:
- [ ] ESP32 has internet access
- [ ] WiFi credentials are correct
- [ ] MQTT broker URL matches `.env.local`
- [ ] Username/password match (or both empty)
- [ ] Port is correct (1883 or 8883)

**Debug Steps**:
1. Open Serial Monitor (115200 baud)
2. Check connection messages
3. Verify "Connected to MQTT" appears
4. Test with MQTT Explorer

## Example Configurations

### Development (Public Broker)

**.env.local**:
```env
MQTT_BROKER_URL=mqtt://broker.hivemq.com:1883
MQTT_USERNAME=
MQTT_PASSWORD=
```

**ESP32**:
```cpp
const char* MQTT_SERVER = "broker.hivemq.com";
const int MQTT_PORT = 1883;
const char* MQTT_USERNAME = "";
const char* MQTT_PASSWORD = "";
```

### Production (HiveMQ Cloud)

**.env.local**:
```env
MQTT_BROKER_URL=mqtts://abc123.s1.eu.hivemq.cloud:8883
MQTT_USERNAME=smart-curtain-user
MQTT_PASSWORD=SecurePassword123!
```

**ESP32**:
```cpp
const char* MQTT_SERVER = "abc123.s1.eu.hivemq.cloud";
const int MQTT_PORT = 8883;
const char* MQTT_USERNAME = "smart-curtain-user";
const char* MQTT_PASSWORD = "SecurePassword123!";
```

### Production (Self-Hosted)

**.env.local**:
```env
MQTT_BROKER_URL=mqtt://192.168.1.100:1883
MQTT_USERNAME=curtain_app
MQTT_PASSWORD=MySecurePass456
```

**ESP32**:
```cpp
const char* MQTT_SERVER = "192.168.1.100";
const int MQTT_PORT = 1883;
const char* MQTT_USERNAME = "curtain_app";
const char* MQTT_PASSWORD = "MySecurePass456";
```

## Monitoring MQTT Traffic

### View All Messages

```bash
mosquitto_sub -h your-broker.com -u username -P password -v -t "#"
```

### View Curtain Messages Only

```bash
mosquitto_sub -h your-broker.com -u username -P password -v -t "/curtain/#"
```

### View Specific Curtain

```bash
mosquitto_sub -h your-broker.com -u username -P password -v -t "/curtain/curtain-001/#"
```

## Need Help?

- Check server logs for MQTT connection errors
- Use MQTT Explorer for debugging
- Verify all credentials match exactly
- Test with mosquitto_pub/sub first
- Check firewall and network settings

## Additional Resources

- [MQTT.org](https://mqtt.org/) - MQTT Protocol Documentation
- [HiveMQ Blog](https://www.hivemq.com/blog/) - MQTT Tutorials
- [Mosquitto Documentation](https://mosquitto.org/documentation/) - Mosquitto MQTT Broker
- [MQTT Explorer](http://mqtt-explorer.com/) - GUI Testing Tool
