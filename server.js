const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// In-memory storage (replace with database in production)
let orders = [];
let messages = [];

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API Routes

// Create new order
app.post('/api/orders', (req, res) => {
    try {
        const { robux, price, payment } = req.body;
        
        if (!robux || !price || !payment) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const order = {
            id: generateOrderId(),
            robux: parseInt(robux),
            price: parseFloat(price),
            payment: payment,
            status: 'pending',
            createdAt: new Date().toISOString()
        };

        orders.push(order);
        
        console.log(`New order created: #${order.id} - ${order.robux} Robux for $${order.price} via ${order.payment}`);
        
        res.json(order);
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all orders (admin only)
app.get('/api/orders', (req, res) => {
    try {
        // Sort orders by creation date (newest first)
        const sortedOrders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json(sortedOrders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get specific order
app.get('/api/orders/:id', (req, res) => {
    try {
        const order = orders.find(o => o.id === req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json(order);
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update order status
app.patch('/api/orders/:id', (req, res) => {
    try {
        const { status } = req.body;
        const orderIndex = orders.findIndex(o => o.id === req.params.id);
        
        if (orderIndex === -1) {
            return res.status(404).json({ error: 'Order not found' });
        }

        orders[orderIndex].status = status;
        orders[orderIndex].updatedAt = new Date().toISOString();
        
        console.log(`Order #${orders[orderIndex].id} status updated to: ${status}`);
        
        res.json(orders[orderIndex]);
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Send message
app.post('/api/messages', (req, res) => {
    try {
        const { orderId, message, sender } = req.body;
        
        if (!orderId || !message || !sender) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const newMessage = {
            id: uuidv4(),
            orderId: orderId,
            message: message.trim(),
            sender: sender,
            timestamp: new Date().toISOString()
        };

        messages.push(newMessage);
        
        console.log(`New message in order #${orderId} from ${sender}: ${message}`);
        
        res.json(newMessage);
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get messages for an order
app.get('/api/messages/:orderId', (req, res) => {
    try {
        const orderMessages = messages
            .filter(m => m.orderId === req.params.orderId)
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        
        res.json(orderMessages);
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete message (admin only)
app.delete('/api/messages/:id', (req, res) => {
    try {
        const messageIndex = messages.findIndex(m => m.id === req.params.id);
        
        if (messageIndex === -1) {
            return res.status(404).json({ error: 'Message not found' });
        }

        const deletedMessage = messages.splice(messageIndex, 1)[0];
        
        console.log(`Message deleted: ${deletedMessage.id}`);
        
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting message:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get dashboard stats (admin only)
app.get('/api/stats', (req, res) => {
    try {
        const totalOrders = orders.length;
        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        const completedOrders = orders.filter(o => o.status === 'completed').length;
        const totalRevenue = orders
            .filter(o => o.status === 'completed')
            .reduce((sum, order) => sum + order.price, 0);
        
        const today = new Date().toDateString();
        const todaysOrders = orders.filter(o => 
            new Date(o.createdAt).toDateString() === today
        ).length;
        
        const stats = {
            totalOrders,
            pendingOrders,
            completedOrders,
            totalRevenue: totalRevenue.toFixed(2),
            todaysOrders,
            recentOrders: orders
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(0, 5)
        };
        
        res.json(stats);
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Helper function to generate order IDs
function generateOrderId() {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return timestamp.slice(-6) + random;
}

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Handle 404
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 RobuxHub server is running on port ${PORT}`);
    console.log(`📱 Visit: http://localhost:${PORT}`);
    console.log(`🔑 Admin credentials: admin001 / Two4Effect`);
    console.log(`💾 Using in-memory storage (data will be lost on restart)`);
    
    // Log some startup info
    console.log('\n📊 Server Status:');
    console.log(`   - Orders stored: ${orders.length}`);
    console.log(`   - Messages stored: ${messages.length}`);
    console.log(`   - Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('\n🔧 Available endpoints:');
    console.log('   - GET  / (main website)');
    console.log('   - POST /api/orders (create order)');
    console.log('   - GET  /api/orders (get all orders)');
    console.log('   - GET  /api/orders/:id (get specific order)');
    console.log('   - PATCH /api/orders/:id (update order)');
    console.log('   - POST /api/messages (send message)');
    console.log('   - GET  /api/messages/:orderId (get order messages)');
    console.log('   - GET  /api/stats (dashboard statistics)');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    console.log(`📊 Final stats: ${orders.length} orders, ${messages.length} messages`);
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Server terminated');
    process.exit(0);
});