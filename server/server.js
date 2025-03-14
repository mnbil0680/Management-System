require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('./database');
const db = new Database();

const app = express();


// Middleware
app.use(cors()); 
app.use(bodyParser.json()); 
app.use(bodyParser.urlencoded({ extended: false }));

// Notifications endpoint
app.get('/api/notifications', async (req, res) => {
    try {
        // Simulated notifications data
        const notifications = [
            {
                id: 1,
                message: 'طلب صيانة جديد',
                type: 'primary',
                icon: 'bi-tools',
                date: new Date()
            },
            {
                id: 2,
                message: 'تم إكمال طلب التركيب',
                type: 'success',
                icon: 'bi-check-circle',
                date: new Date()
            }
        ];
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching notifications' });
    }
});

// Error handler middleware
const errorHandler = (err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
};

app.post('/customers', async (req, res) => {
    try {
        const result = await db.addCustomer(req.body);
        if (result.success) {
            res.status(201).json(result.data);
        } else {
            res.status(400).json({ error: result.error });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});
// Customer Routes


app.get('/customers', async (req, res) => {
    try {
       const result = await db.getCustomers(req.body);
        if (result.success) {
            res.status(201).json(result.data);
        } else {
            res.status(400).json({ error: result.error });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/customers/:id', async (req, res) => {
    try {
        const customer = await db.getCustomerById(req.params.id);
        if (!customer) return res.status(404).json({ error: 'Customer not found' });
        if (result.success) {
            res.status(201).json(result.data);
        } else {
            res.status(400).json({ error: result.error });
        }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/customers/:id', async (req, res) => {
    try {
        const result = await db.updateCustomer(req.params.id, req.body);
        if (result.success) {
            res.status(200).json(result.data);
        } else {
            res.status(400).json({ error: result.error });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.delete('/customers/:id', async (req, res) => {
    try {
        const result = await db.deleteCustomer(req.params.id);
        if (result.success) {
            res.status(200).json({ message: 'Customer deleted successfully' });
        } else {
            res.status(400).json({ error: result.error });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});
//////////////////////////////////////////////////////////////////////////////////
// Inventory Routes
app.post('/api/inventory', async (req, res, next) => {
    try {
        const item = await database.createInventoryItem(req.body);
        res.status(201).json(item);
    } catch (error) {
        next(error);
    }
});

app.get('/api/inventory', async (req, res, next) => {
    try {
        const items = await database.getInventoryItems(req.query);
        res.json(items);
    } catch (error) {
        next(error);
    }
});

app.get('/api/inventory/:id', async (req, res, next) => {
    try {
        const item = await database.getInventoryItemById(req.params.id);
        if (!item) return res.status(404).json({ error: 'Item not found' });
        res.json(item);
    } catch (error) {
        next(error);
    }
});

app.put('/api/inventory/:id', async (req, res, next) => {
    try {
        const item = await database.updateInventoryItem(req.params.id, req.body);
        if (!item) return res.status(404).json({ error: 'Item not found' });
        res.json(item);
    } catch (error) {
        next(error);
    }
});

app.delete('/api/inventory/:id', async (req, res, next) => {
    try {
        const item = await database.deleteInventoryItem(req.params.id);
        if (!item) return res.status(404).json({ error: 'Item not found' });
        res.json({ message: 'Item deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// Order Routes
app.post('/api/orders', async (req, res, next) => {
    try {
        const order = await database.createOrder(req.body);
        res.status(201).json(order);
    } catch (error) {
        next(error);
    }
});

app.get('/api/orders', async (req, res, next) => {
    try {
        const orders = await database.getOrders(req.query);
        res.json(orders);
    } catch (error) {
        next(error);
    }
});

app.get('/api/orders/:id', async (req, res, next) => {
    try {
        const order = await database.getOrderById(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (error) {
        next(error);
    }
});

app.put('/api/orders/:id', async (req, res, next) => {
    try {
        const order = await database.updateOrder(req.params.id, req.body);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (error) {
        next(error);
    }
});

app.delete('/api/orders/:id', async (req, res, next) => {
    try {
        const order = await database.deleteOrder(req.params.id);
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// Technician Routes
app.post('/api/technicians', async (req, res, next) => {
    try {
        const technician = await database.createTechnician(req.body);
        res.status(201).json(technician);
    } catch (error) {
        next(error);
    }
});

app.get('/api/technicians', async (req, res, next) => {
    try {
        const technicians = await database.getTechnicians(req.query);
        res.json(technicians);
    } catch (error) {
        next(error);
    }
});

app.get('/api/technicians/:id', async (req, res, next) => {
    try {
        const technician = await database.getTechnicianById(req.params.id);
        if (!technician) return res.status(404).json({ error: 'Technician not found' });
        res.json(technician);
    } catch (error) {
        next(error);
    }
});

app.put('/api/technicians/:id', async (req, res, next) => {
    try {
        const technician = await database.updateTechnician(req.params.id, req.body);
        if (!technician) return res.status(404).json({ error: 'Technician not found' });
        res.json(technician);
    } catch (error) {
        next(error);
    }
});

app.delete('/api/technicians/:id', async (req, res, next) => {
    try {
        const technician = await database.deleteTechnician(req.params.id);
        if (!technician) return res.status(404).json({ error: 'Technician not found' });
        res.json({ message: 'Technician deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// Apply error handler
app.use(errorHandler);

// Start server


const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server has started on port ${port}...`);
    db.connect();
}); // Start the server on port 3000