import amqp from 'amqplib';

export class MessageQueue {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private isConnected = false;

  async connect() {
    try {
      // Try to connect to LavinMQ (default AMQP port 5672)
      const amqpUrl = process.env.AMQP_URL || 'amqp://localhost:5672';
      this.connection = await amqp.connect(amqpUrl);
      this.channel = await this.connection.createChannel();
      
      // Declare exchanges and queues
      await this.channel.assertExchange('chat_updates', 'topic', { durable: true });
      await this.channel.assertQueue('ai_processing_updates', { durable: true });
      
      this.isConnected = true;
      console.log('📢 Connected to LavinMQ successfully');
      
      // Handle connection errors
      this.connection.on('error', (err) => {
        console.error('LavinMQ connection error:', err);
        this.isConnected = false;
      });
      
      this.connection.on('close', () => {
        console.log('LavinMQ connection closed');
        this.isConnected = false;
      });
      
    } catch (error) {
      console.warn('LavinMQ not available, falling back to cache invalidation:', error.message);
      this.isConnected = false;
    }
  }

  async publishAIUpdate(sessionId: number, messageId: number, status: string, data?: any) {
    if (!this.isConnected || !this.channel) {
      console.log('LavinMQ not connected, skipping message publish');
      return;
    }

    try {
      const message = {
        sessionId,
        messageId,
        status,
        data,
        timestamp: new Date().toISOString()
      };

      const routingKey = `ai.session.${sessionId}.update`;
      await this.channel.publish(
        'chat_updates',
        routingKey,
        Buffer.from(JSON.stringify(message)),
        { persistent: true }
      );

      console.log(`📤 Published AI update for session ${sessionId}`);
    } catch (error) {
      console.error('Failed to publish AI update:', error);
    }
  }

  async subscribeToAIUpdates(sessionId: number, callback: (data: any) => void) {
    if (!this.isConnected || !this.channel) {
      console.log('LavinMQ not connected, cannot subscribe');
      return null;
    }

    try {
      const queueName = `ai_updates_session_${sessionId}`;
      await this.channel.assertQueue(queueName, { 
        durable: false, 
        autoDelete: true,
        expires: 60000 // Auto-delete after 1 minute of inactivity
      });
      
      const routingKey = `ai.session.${sessionId}.update`;
      await this.channel.bindQueue(queueName, 'chat_updates', routingKey);

      const consumerTag = await this.channel.consume(queueName, (msg) => {
        if (msg) {
          try {
            const data = JSON.parse(msg.content.toString());
            callback(data);
            this.channel?.ack(msg);
          } catch (error) {
            console.error('Failed to parse AI update message:', error);
            this.channel?.nack(msg, false, false);
          }
        }
      });

      console.log(`📥 Subscribed to AI updates for session ${sessionId}`);
      return consumerTag?.consumerTag || null;
    } catch (error) {
      console.error('Failed to subscribe to AI updates:', error);
      return null;
    }
  }

  async unsubscribe(consumerTag: string) {
    if (!this.isConnected || !this.channel) {
      return;
    }

    try {
      await this.channel.cancel(consumerTag);
      console.log(`📤 Unsubscribed from AI updates: ${consumerTag}`);
    } catch (error) {
      console.error('Failed to unsubscribe:', error);
    }
  }

  async close() {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      this.isConnected = false;
      console.log('LavinMQ connection closed cleanly');
    } catch (error) {
      console.error('Error closing LavinMQ connection:', error);
    }
  }

  isReady() {
    return this.isConnected;
  }
}

// Singleton instance
export const messageQueue = new MessageQueue();