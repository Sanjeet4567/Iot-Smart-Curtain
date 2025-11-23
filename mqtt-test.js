const mqtt = require('mqtt');

// Your HiveMQ Cloud credentials
const MQTT_BROKER_URL = 'mqtts://55813eb8422a4b109a34324aa3824e5d.s1.eu.hivemq.cloud:8883';
const MQTT_USERNAME = 'nodered';
const MQTT_PASSWORD = 'nodered@5A';

console.log('Testing MQTT connection...');
console.log('Broker:', MQTT_BROKER_URL);
console.log('Username:', MQTT_USERNAME);

const client = mqtt.connect(MQTT_BROKER_URL, {
  username: MQTT_USERNAME,
  password: MQTT_PASSWORD,
  clientId: `test-client-${Math.random().toString(16).slice(2, 10)}`,
  clean: true,
  reconnectPeriod: 5000,
  connectTimeout: 10000,
});

client.on('connect', () => {
  console.log('✅ Successfully connected to HiveMQ Cloud!');
  
  // Test publish
  const testTopic = '/test/connection';
  const testMessage = JSON.stringify({ test: true, timestamp: new Date().toISOString() });
  
  client.publish(testTopic, testMessage, { qos: 1 }, (error) => {
    if (error) {
      console.error('❌ Failed to publish test message:', error);
    } else {
      console.log('📤 Test message published successfully');
    }
    
    // Disconnect after test
    setTimeout(() => {
      client.end();
      console.log('🔌 Test completed, disconnected');
    }, 2000);
  });
});

client.on('error', (error) => {
  console.error('❌ MQTT Connection Error:', error.message);
  process.exit(1);
});

client.on('close', () => {
  console.log('🔌 MQTT Connection closed');
});

client.on('reconnect', () => {
  console.log('🔄 Attempting to reconnect...');
});

// Timeout after 15 seconds
setTimeout(() => {
  if (!client.connected) {
    console.error('⏰ Connection timeout - check your credentials and network');
    process.exit(1);
  }
}, 15000);