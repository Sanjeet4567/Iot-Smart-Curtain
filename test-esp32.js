const mqtt = require('mqtt');

console.log('🔧 Starting ESP32 Communication Test...\n');

// Connect to the same broker as ESP32
const client = mqtt.connect('mqtt://broker.hivemq.com:1883');

let testStep = 0;
const testSteps = [
  'Connect to MQTT broker',
  'Subscribe to status updates',
  'Send position command (25%)',
  'Send position command (75%)',
  'Send position command (0%)',
  'Complete test'
];

function runNextTest() {
  testStep++;
  
  switch(testStep) {
    case 3:
      console.log(`\n📤 Step ${testStep}: ${testSteps[testStep-1]}`);
      client.publish('curtain/test123/command', JSON.stringify({
        action: 'position',
        position: 25
      }));
      setTimeout(runNextTest, 3000);
      break;
      
    case 4:
      console.log(`\n📤 Step ${testStep}: ${testSteps[testStep-1]}`);
      client.publish('curtain/test123/command', JSON.stringify({
        action: 'position',
        position: 75
      }));
      setTimeout(runNextTest, 3000);
      break;
      
    case 5:
      console.log(`\n📤 Step ${testStep}: ${testSteps[testStep-1]}`);
      client.publish('curtain/test123/command', JSON.stringify({
        action: 'position',
        position: 0
      }));
      setTimeout(runNextTest, 3000);
      break;
      
    case 6:
      console.log(`\n✅ Step ${testStep}: ${testSteps[testStep-1]}`);
      console.log('\n🎉 Test completed! If you received status messages above,');
      console.log('   your ESP32 is communicating properly.');
      client.end();
      process.exit(0);
      break;
  }
}

client.on('connect', () => {
  console.log(`✅ Step 1: ${testSteps[0]}`);
  
  // Subscribe to ESP32 status updates
  client.subscribe('curtain/test123/status', (err) => {
    if (err) {
      console.error('❌ Subscribe error:', err);
    } else {
      console.log(`✅ Step 2: ${testSteps[1]}`);
      console.log('📡 Waiting for ESP32 responses...\n');
      
      // Start sending commands after 2 seconds
      setTimeout(runNextTest, 2000);
    }
  });
});

client.on('message', (topic, message) => {
  console.log(`📨 Received from ESP32:`);
  console.log(`   Topic: ${topic}`);
  console.log(`   Message: ${message.toString()}`);
  
  try {
    const data = JSON.parse(message.toString());
    console.log(`   Status: ${data.status}`);
    console.log(`   Position: ${data.position}%`);
    console.log(`   Timestamp: ${data.timestamp}ms`);
  } catch (e) {
    console.log('   (Raw message - not JSON)');
  }
});

client.on('error', (error) => {
  console.error('❌ MQTT Error:', error);
});

client.on('disconnect', () => {
  console.log('📡 MQTT Client disconnected');
});

// Timeout after 30 seconds
setTimeout(() => {
  console.log('\n⏰ Test timeout reached');
  client.end();
  process.exit(1);
}, 30000);