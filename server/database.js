const mongoose = require('mongoose');
const Customer = require('./models/customerSchema');
const Inventory = require('./models/inventorySchema');
const Order = require('./models/orderSchema');
const Technician = require('./models/technicianSchema');
const NodeCache = require('node-cache');

class Database {
    constructor() {
        this.isConnected = false;
        this.cache = new NodeCache({ stdTTL: 300 }); // Cache with 5 minutes TTL
        this.retryAttempts = 3;
        this.retryDelay = 1000; // 1 second
    }

    async connect(uri = 'mongodb://localhost:27017/management_system', poolSize = 10) {
        try {
            await mongoose.connect(uri, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                maxPoolSize: poolSize,
                serverSelectionTimeoutMS: 5000,
                socketTimeoutMS: 45000
            });
            
            // Create indexes for better query performance
            await Customer.createIndexes();
            await Inventory.createIndexes();
            await Order.createIndexes();
            await Technician.createIndexes();
            this.isConnected = true;
            console.log('Connected to MongoDB successfully');
        } catch (error) {
            console.error('MongoDB connection error:', error);
            throw error;
        }
    }

    async addCustomer(customerData) {
        try {
            const customer = new Customer(customerData);
            const savedCustomer = await customer.save();
            return { success: true, data: savedCustomer };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Customer CRUD Operations
    

    // async getCustomers(id = null) {
    //     try {
    //         if (id) {
    //             const customer = await Customer.findById(id);
    //             return { success: true, data: customer };
    //         } else {
    //             const customers = await Customer.find().sort({ date: -1 });
    //             return { success: true, data: customers };
    //         }
    //     } catch (error) {
    //         return { success: false, error: error.message };
    //     }
    // }

    async getCustomers(filter = {}, useCache = true) {
        try {
            const cacheKey = `customers:${JSON.stringify(filter)}`;
            
            if (useCache) {
                const cachedData = this.cache.get(cacheKey);
                if (cachedData) return cachedData;
            }
            
            const customers = await Customer.find(filter);            
            if (useCache) this.cache.set(cacheKey, customers);
            return customers;
        } catch (error) {
            console.error('Error getting customers:', error);
            throw error;
        }
    }

    async getCustomerById(id) {
        try {
            return await Customer.findById(id);
        } catch (error) {
            console.error('Error getting customer:', error);
            throw error;
        }
    }

    async updateCustomer(id, updateData) {
        try {
            return await Customer.findByIdAndUpdate(id, updateData, { new: true });
        } catch (error) {
            console.error('Error updating customer:', error);
            throw error;
        }
    }

    async deleteCustomer(id) {
        try {
            return await Customer.findByIdAndDelete(id);
        } catch (error) {
            console.error('Error deleting customer:', error);
            throw error;
        }
    }

    // Inventory CRUD Operations
    async createInventoryItem(itemData) {
        try {
            const item = new Inventory(itemData);
            return await item.save();
        } catch (error) {
            console.error('Error creating inventory item:', error);
            throw error;
        }
    }

    async getInventoryItems(filter = {}) {
        try {
            return await Inventory.find(filter);
        } catch (error) {
            console.error('Error getting inventory items:', error);
            throw error;
        }
    }

    async getInventoryItemById(id) {
        try {
            return await Inventory.findById(id);
        } catch (error) {
            console.error('Error getting inventory item:', error);
            throw error;
        }
    }

    async updateInventoryItem(id, updateData) {
        try {
            return await Inventory.findByIdAndUpdate(id, updateData, { new: true });
        } catch (error) {
            console.error('Error updating inventory item:', error);
            throw error;
        }
    }

    async deleteInventoryItem(id) {
        try {
            return await Inventory.findByIdAndDelete(id);
        } catch (error) {
            console.error('Error deleting inventory item:', error);
            throw error;
        }
    }

    // Order CRUD Operations
    async createOrder(orderData) {
        try {
            const order = new Order(orderData);
            return await order.save();
        } catch (error) {
            console.error('Error creating order:', error);
            throw error;
        }
    }

    async getOrders(filter = {}, useCache = true) {
        try {
            const cacheKey = `orders:${JSON.stringify(filter)}`;
            
            if (useCache) {
                const cachedData = this.cache.get(cacheKey);
                if (cachedData) return cachedData;
            }
            
            const orders = await Order.find(filter).populate('customerId').populate('technician');
            if (useCache) this.cache.set(cacheKey, orders);
            return orders;
        } catch (error) {
            console.error('Error getting orders:', error);
            throw error;
        }
    }

    async getOrderById(id) {
        try {
            return await Order.findById(id).populate('customerId').populate('technician');
        } catch (error) {
            console.error('Error getting order:', error);
            throw error;
        }
    }

    async updateOrder(id, updateData) {
        const session = await mongoose.startSession();
        try {
            session.startTransaction();
            
            const order = await Order.findById(id).session(session);
            if (!order) throw new Error('Order not found');
            
            // Update inventory if items are modified
            if (updateData.items) {
                for (const item of updateData.items) {
                    const inventory = await Inventory.findById(item.itemId).session(session);
                    if (!inventory) throw new Error(`Inventory item ${item.itemId} not found`);
                    
                    const oldItem = order.items.find(i => i.itemId.toString() === item.itemId.toString());
                    const quantityDiff = oldItem ? item.quantity - oldItem.quantity : item.quantity;
                    
                    inventory.quantity -= quantityDiff;
                    if (inventory.quantity < 0) throw new Error(`Insufficient inventory for item ${item.itemId}`);
                    
                    await inventory.save({ session });
                }
            }
            
            const updatedOrder = await Order.findByIdAndUpdate(id, updateData, { new: true, session });
            await session.commitTransaction();
            return updatedOrder;
        } catch (error) {
            await session.abortTransaction();
            console.error('Error updating order:', error);
            throw error;
        } finally {
            session.endSession();
        }
        try {
            return await Order.findByIdAndUpdate(id, updateData, { new: true });
        } catch (error) {
            console.error('Error updating order:', error);
            throw error;
        }
    }

    async deleteOrder(id) {
        try {
            return await Order.findByIdAndDelete(id);
        } catch (error) {
            console.error('Error deleting order:', error);
            throw error;
        }
    }

    // Technician CRUD Operations
    async createTechnician(technicianData) {
        try {
            const technician = new Technician(technicianData);
            return await technician.save();
        } catch (error) {
            console.error('Error creating technician:', error);
            throw error;
        }
    }

    async getTechnicians(filter = {}) {
        try {
            return await Technician.find(filter);
        } catch (error) {
            console.error('Error getting technicians:', error);
            throw error;
        }
    }

    async getTechnicianById(id) {
        try {
            return await Technician.findById(id);
        } catch (error) {
            console.error('Error getting technician:', error);
            throw error;
        }
    }

    async updateTechnician(id, updateData) {
        try {
            return await Technician.findByIdAndUpdate(id, updateData, { new: true });
        } catch (error) {
            console.error('Error updating technician:', error);
            throw error;
        }
    }

    async deleteTechnician(id) {
        try {
            return await Technician.findByIdAndDelete(id);
        } catch (error) {
            console.error('Error deleting technician:', error);
            throw error;
        }
    }

    // Bulk Operations
    async bulkCreateCustomers(customersData) {
        try {
            return await Customer.insertMany(customersData);
        } catch (error) {
            console.error('Error bulk creating customers:', error);
            throw error;
        }
    }

    async bulkUpdateInventory(updates) {
        const session = await mongoose.startSession();
        try {
            session.startTransaction();
            
            const operations = updates.map(update => ({
                updateOne: {
                    filter: { _id: update.id },
                    update: { $set: update.data }
                }
            }));
            
            await Inventory.bulkWrite(operations, { session });
            await session.commitTransaction();
        } catch (error) {
            await session.abortTransaction();
            console.error('Error bulk updating inventory:', error);
            throw error;
        } finally {
            session.endSession();
        }
    }

    // Retry Mechanism
    async withRetry(operation) {
        let lastError;
        
        for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error;
                if (attempt < this.retryAttempts) {
                    await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
                }
            }
        }
        
        throw lastError;
    }

    // Cache Management
    clearCache() {
        this.cache.flushAll();
    }

    // Utility Methods
    async disconnect() {
        try {
            await mongoose.disconnect();
            this.isConnected = false;
            console.log('Disconnected from MongoDB');
        } catch (error) {
            console.error('Error disconnecting from MongoDB:', error);
            throw error;
        }
    }
}

module.exports = Database;