# ESP32 Servo Motor Setup Guide

This guide covers the hardware setup for using a 180-degree servo motor with your smart curtain system.

## Why Servo Motor?

**Advantages over Stepper Motor:**
- ✅ **Simpler wiring** - Only 3 wires (VCC, GND, Signal)
- ✅ **No driver board needed** - Direct connection to ESP32
- ✅ **Position feedback** - Servo has built-in position control
- ✅ **Less power consumption** - Only draws current when moving
- ✅ **Quieter operation** - Smoother movement
- ✅ **Easier to code** - Simple library support

## Hardware Requirements

### Option 1: Small Servo (Recommended for Light Curtains)

**SG90 Micro Servo**
- Torque: 1.8 kg-cm
- Voltage: 4.8-6V
- Current: 100-250mA (no load), 500-700mA (stall)
- Weight: 9g
- Price: ~$2-5

**Good for:**
- Small model curtains
- Light fabric curtains
- Testing and prototyping

### Option 2: Standard Servo (Recommended for Real Curtains)

**MG996R Metal Gear Servo**
- Torque: 9.4 kg-cm (4.8V) or 11 kg-cm (6V)
- Voltage: 4.8-7.2V
- Current: 500-900mA (no load), 2.5A (stall)
- Weight: 55g
- Price: ~$5-10

**Good for:**
- Medium weight curtains
- Real home installations
- Reliable long-term use

### Option 3: High-Torque Servo (For Heavy Curtains)

**DS3218MG Digital Servo**
- Torque: 20 kg-cm (6V)
- Voltage: 4.8-6.8V
- Current: 1.5A (no load), 4A (stall)
- Weight: 60g
- Price: ~$12-20

**Good for:**
- Heavy curtains
- Multiple curtain layers
- Commercial installations

## Wiring Diagram

### For SG90 (Small Servo)

```
ESP32         SG90 Servo
GPIO 18  →    Signal (Orange/Yellow wire)
5V       →    VCC (Red wire)
GND      →    GND (Brown/Black wire)
```

**Note**: SG90 can be powered from ESP32's 5V pin (draws ~500mA max)

### For MG996R/DS3218MG (Large Servos)

```
ESP32              External PSU         Servo
GPIO 18  →  ─────────────────────────→  Signal (Orange wire)
GND      →  ──┬──  GND (PSU)  ──┬─────→  GND (Brown wire)
              │                  │
              └──────────────────┘
                     5-6V  ───────────→  VCC (Red wire)
```

**⚠️ Important**: 
- **DO NOT** power large servos from ESP32's 5V pin!
- Use external 5-6V power supply (2-3A minimum)
- **MUST** connect grounds together (common ground)

## Recommended External Power Supply

- **5V 3A Power Supply** (USB or barrel jack)
- **6V Battery Pack** (4x AA batteries = 6V)
- **Buck Converter** (step down from 9V/12V to 5V)

## Physical Mounting Options

### Option 1: Direct Mount (Simple)

Attach servo horn directly to curtain string/cord:

```
      Servo
        │
    Horn ──→ [String attached with screw/glue]
        │
        ↓
    Curtain Cord
```

### Option 2: Pulley System (Recommended)

Use servo to wind/unwind curtain cord on a spool:

```
      Servo
        │
    Horn ──→ [Spool/Drum]
              ↻ Wind
        │     │
        │     ↓
     Curtain Cord
```

### Option 3: Rack and Pinion

Servo rotates pinion gear that moves curtain on a rack:

```
    [Servo with pinion gear]
           ↻
    [───Rack───] ← Curtain attached
```

## Wiring Steps

### Step 1: Identify Servo Wires

Standard color coding:
- **Red/Orange** = VCC (Power +)
- **Brown/Black** = GND (Ground -)
- **Orange/Yellow/White** = Signal (Control)

### Step 2: Connect to ESP32

1. **Signal Wire** → GPIO 18 on ESP32
2. **GND Wire** → Any GND pin on ESP32
3. **VCC Wire** → 5V (small servo) or External PSU (large servo)

### Step 3: Secure Connections

- Use jumper wires or solder connections
- Use heat shrink tubing for insulation
- Consider using a breadboard for testing

## Arduino Library Installation

1. Open Arduino IDE
2. Go to **Sketch** → **Include Library** → **Manage Libraries**
3. Search for **"ESP32Servo"** by Kevin Harrington
4. Click **Install**

## Testing Your Servo

### Test 1: Basic Movement

Upload the code and open Serial Monitor (115200 baud). The servo should:
1. Initialize to 0° (closed)
2. Connect to WiFi
3. Connect to MQTT

### Test 2: Manual Control

Send a test message using MQTT Explorer or mosquitto_pub:

```bash
# Move to 50%
mosquitto_pub -h broker.hivemq.com -t "/curtain/curtain-001" -m '{"position":50}'

# Move to fully open (100%)
mosquitto_pub -h broker.hivemq.com -t "/curtain/curtain-001" -m '{"position":100}'

# Close (0%)
mosquitto_pub -h broker.hivemq.com -t "/curtain/curtain-001" -m '{"position":0}'
```

### Test 3: Web App Control

1. Add curtain in web app with UUID "curtain-001"
2. Use slider to control position
3. Watch servo move and Serial Monitor output

## Configuration Options

### Adjust Servo Speed

In the ESP32 code, change:
```cpp
const int SERVO_DELAY = 20;  // Milliseconds between steps
```

- **Lower value** (10-15ms) = Faster movement
- **Higher value** (30-50ms) = Slower, smoother movement

### Adjust Angle Range

If your servo doesn't need full 180° range:
```cpp
const int SERVO_MIN_ANGLE = 0;    // Starting angle
const int SERVO_MAX_ANGLE = 180;  // Ending angle
```

For example, for 90° range:
```cpp
const int SERVO_MIN_ANGLE = 45;   // Start at 45°
const int SERVO_MAX_ANGLE = 135;  // End at 135°
```

### Change Control Pin

To use a different GPIO pin:
```cpp
#define SERVO_PIN 18  // Change to your desired GPIO
```

Safe GPIO pins for ESP32:
- GPIO 13, 14, 15, 16, 17, 18, 19, 21, 22, 23

**Avoid**: GPIO 0, 1, 3, 6-11 (used for boot/flash)

## Troubleshooting

### Servo Not Moving

**Check:**
- [ ] Power connections (VCC and GND)
- [ ] Signal wire to GPIO 18
- [ ] ESP32Servo library installed
- [ ] Serial Monitor shows "Servo attached"

**Try:**
- Different GPIO pin
- Check servo with a multimeter (should show ~5V on VCC)
- Test servo with Arduino example code first

### Servo Jitters/Twitches

**Causes:**
- Insufficient power supply
- Noise on signal line
- EMI interference

**Solutions:**
- Use external power supply
- Add 100µF capacitor between servo VCC and GND
- Use shorter wires
- Add 470Ω resistor in series with signal line

### ESP32 Resets When Servo Moves

**Cause**: Servo drawing too much current from ESP32

**Solution**: 
- **MUST use external power supply**
- Never power MG996R or larger from ESP32

### Servo Moves Opposite Direction

**Solutions:**

Option 1 - Swap min/max angles:
```cpp
const int SERVO_MIN_ANGLE = 180;
const int SERVO_MAX_ANGLE = 0;
```

Option 2 - Reverse in code (modify `moveServoToTarget()`)

### Position Not Accurate

**Causes:**
- Mechanical slipping
- Servo lost steps
- Calibration needed

**Solution:**
- Add position feedback sensor (limit switches)
- Recalibrate by setting curtain to known position
- Call `resetPosition()` function

## Power Consumption

### SG90 (Small Servo)
- Idle: 10-20mA
- Moving: 100-250mA
- Stall: 500-700mA

### MG996R (Standard Servo)
- Idle: 50-100mA
- Moving: 500-900mA
- Stall: 2.5A

### Power Supply Recommendations
- **SG90**: ESP32 5V pin (OK)
- **MG996R**: 5V 2A external supply (minimum)
- **DS3218MG**: 6V 3A external supply (minimum)

## Mechanical Design Tips

### For Curtain Rod

1. **3D Print a Spool**: Design spool to attach to servo horn
2. **Attach String**: Tie curtain cord to spool
3. **Mount Servo**: Secure servo to wall/window frame
4. **Test Movement**: Ensure smooth operation

### For Roller Blinds

1. **Servo Horn**: Attach to roller mechanism
2. **Gear Ratio**: Use gears if more torque needed
3. **Support Structure**: Ensure servo is well-mounted

### For Vertical Blinds

1. **Rotation Mechanism**: Servo rotates blind slats
2. **Gear System**: Connect servo to blind control wand
3. **Angle Mapping**: 0° = closed, 180° = open

## Safety Considerations

⚠️ **Electrical Safety**
- Use proper power supply ratings
- Don't exceed servo voltage specs
- Use fuses for large servos (2A fuse recommended)

⚠️ **Mechanical Safety**
- Ensure servo can't damage curtain mechanism
- Add limit switches to prevent over-rotation
- Test with no load first

⚠️ **Fire Safety**
- Don't leave servos stalled (drawing high current)
- Monitor temperature during operation
- Use quality power supplies with overcurrent protection

## Next Steps

1. ✅ Wire your servo to ESP32
2. ✅ Install ESP32Servo library
3. ✅ Upload the code
4. ✅ Test with Serial Monitor
5. ✅ Control from web app
6. ✅ Attach to curtain mechanism
7. ✅ Fine-tune movement and speed
8. ✅ Create schedules!

## Additional Resources

- [ESP32Servo Library Docs](https://github.com/madhephaestus/ESP32Servo)
- [Servo Motor Tutorial](https://www.arduino.cc/en/Tutorial/Sweep)
- [Power Supply Guide](https://www.pololu.com/docs/0J55)

Happy automating! 🎉
