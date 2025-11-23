const mqtt = require('mqtt');

// Use the same broker as ESP32
const client = mqtt.connect('mqtt://broker.hivemq.com:1883');

client.on('connect', () => {
    console.log('Connected to MQTT broker');
    
    // Subscribe to response topic
    client.subscribe('curtain/+/status', (err) => {
        if (err) {
            console.error('Subscribe error:', err);
        } else {
            console.log('Subscribed to curtain status updates');
        }
    });
    
    // Test sending a command
    setTimeout(() => {
        const command = {
            action: 'position',
            position: 50
        };
        
        client.publish('curtain/test123/command', JSON.stringify(command));
        console.log('Sent test command:', command);
    }, 2000);
});

client.on('message', (topic, message) => {
    console.log('Received message:', topic, message.toString());
});

client.on('error', (error) => {
    console.error('MQTT Error:', error);
});

client.on('disconnect', () => {
    console.log('MQTT Client disconnected');
});

// Keep the script running
setTimeout(() => {
    client.end();
    console.log('Test completed');
    process.exit(0);
}, 10000);