import mqtt, { MqttClient } from 'mqtt';

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://broker.hivemq.com:1883';
const MQTT_USERNAME = process.env.MQTT_USERNAME;
const MQTT_PASSWORD = process.env.MQTT_PASSWORD;

let client: MqttClient | null = null;

export const getMqttClient = (): MqttClient => {
  if (!client || !client.connected) {
    const options: any = {
      clientId: `smart-curtain-server-${Math.random().toString(16).slice(2, 10)}`,
      clean: true,
      reconnectPeriod: 5000, // Increased retry period
      connectTimeout: 10000, // 10 second connection timeout
      keepalive: 60, // Keep connection alive
    };

    // Add authentication if credentials are provided
    if (MQTT_USERNAME && MQTT_PASSWORD) {
      options.username = MQTT_USERNAME;
      options.password = MQTT_PASSWORD;
      console.log('MQTT Client: Using authentication');
    }

    client = mqtt.connect(MQTT_BROKER_URL, options);

    client.on('connect', () => {
      console.log('✅ MQTT Client connected to', MQTT_BROKER_URL);
    });

    client.on('error', (error) => {
      console.error('❌ MQTT Client error:', error.message);
    });

    client.on('close', () => {
      console.log('🔌 MQTT Client disconnected - will attempt to reconnect...');
    });

    client.on('reconnect', () => {
      console.log('🔄 MQTT Client attempting to reconnect...');
    });

    client.on('offline', () => {
      console.log('📴 MQTT Client went offline');
    });
  }

  return client;
};

export const publishCurtainCommand = (curtainUuid: string, position: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    const client = getMqttClient();
    const topic = `/curtain/${curtainUuid}`;
    const message = JSON.stringify({ position });

    // Wait for connection if not connected
    if (!client.connected) {
      console.log('🔗 MQTT Client not connected, waiting...');
      
      const timeout = setTimeout(() => {
        reject(new Error('MQTT connection timeout - broker may be unreachable'));
      }, 15000); // 15 second timeout

      client.once('connect', () => {
        clearTimeout(timeout);
        publishMessage();
      });

      client.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
    } else {
      publishMessage();
    }

    function publishMessage() {
      client.publish(topic, message, { qos: 1 }, (error) => {
        if (error) {
          console.error('❌ Failed to publish MQTT message:', error.message);
          reject(error);
        } else {
          console.log(`📤 Published to ${topic}:`, message);
          resolve();
        }
      });
    }
  });
};

export const subscribeToCurtainStatus = (curtainUuid: string, callback: (position: number) => void) => {
  const client = getMqttClient();
  const topic = `/curtain/${curtainUuid}/status`;

  client.subscribe(topic, { qos: 1 }, (error) => {
    if (error) {
      console.error('Failed to subscribe to topic:', error);
    } else {
      console.log(`Subscribed to ${topic}`);
    }
  });

  client.on('message', (receivedTopic, message) => {
    if (receivedTopic === topic) {
      try {
        const data = JSON.parse(message.toString());
        if (typeof data.position === 'number') {
          callback(data.position);
        }
      } catch (error) {
        console.error('Failed to parse MQTT message:', error);
      }
    }
  });
};
