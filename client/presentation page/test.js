// Fetch data from API endpoints
async function fetchData(endpoint) {
    try {
        const response = await fetch(`http://localhost:3000${endpoint}`);
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error(`Error fetching data from ${endpoint}:`, error);
        return null;
    }
}

// Update statistics cards
async function updateStatistics() {
    // Fetch data for each statistic
    const customers = await fetchData('/customers');
    const technicians = await fetchData('/api/technicians');
    const inventory = await fetchData('/api/inventory');
    const orders = await fetchData('/api/orders');

    // Update DOM elements
    if (customers) document.getElementById('customerCount').textContent = customers.length;
    if (technicians) document.getElementById('technicianCount').textContent = technicians.length;
    if (inventory) document.getElementById('inventoryCount').textContent = inventory.length;
    if (orders) document.getElementById('orderCount').textContent = orders.length;
}

// Update recent customers table
async function updateRecentCustomers() {
    const customers = await fetchData('/customers');
    const tbody = document.getElementById('recentCustomers');
    
    if (!customers) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    // Sort customers by date and get the most recent 5
    const recentCustomers = customers
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    tbody.innerHTML = recentCustomers.map(customer => `
        <tr>
            <td>${customer.name}</td>
            <td>${customer.phone}</td>
            <td>${customer.address}</td>
        </tr>
    `).join('');
}

// Update recent orders table
async function updateRecentOrders() {
    const orders = await fetchData('/api/orders');
    const tbody = document.getElementById('recentOrders');

    if (!orders) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    // Sort orders by date and get the most recent 5
    const recentOrders = orders
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    tbody.innerHTML = recentOrders.map(order => `
        <tr>
            <td>${order.orderId}</td>
            <td>${order.type === 'maintenance' ? 'صيانة' : 'تركيب'}</td>
            <td>
                <span class="badge ${getStatusBadgeClass(order.status)}">
                    ${getStatusText(order.status)}
                </span>
            </td>
        </tr>
    `).join('');
}

// Helper function to get status badge class
function getStatusBadgeClass(status) {
    const statusClasses = {
        'pending': 'bg-warning',
        'in-progress': 'bg-primary',
        'completed': 'bg-success',
        'cancelled': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Helper function to get status text in Arabic
function getStatusText(status) {
    const statusText = {
        'pending': 'قيد الانتظار',
        'in-progress': 'قيد التنفيذ',
        'completed': 'مكتمل',
        'cancelled': 'ملغي'
    };
    return statusText[status] || status;
}

// Initialize the dashboard
// Add these functions after the existing ones

// Update main customers table
async function updateCustomersTable() {
    const customers = await fetchData('/customers');
    const tbody = document.querySelector('#customersTable tbody');
    
    if (!customers) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    tbody.innerHTML = customers.map(customer => `
        <tr>
            <td>${customer.name}</td>
            <td>${customer.email || '-'}</td>
            <td>${customer.phone}</td>
            <td>${customer.address}</td>
            <td>${new Date(customer.createdAt).toLocaleDateString('ar-SA')}</td>
        </tr>
    `).join('');
}

// Update main technicians table
async function updateTechniciansTable() {
    const technicians = await fetchData('/api/technicians');
    const tbody = document.querySelector('#techniciansTable tbody');
    
    if (!technicians) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    tbody.innerHTML = technicians.map(tech => `
        <tr>
            <td>${tech.employeeId}</td>
            <td>${tech.name}</td>
            <td>${tech.phone}</td>
            <td>${tech.specialization.join(', ')}</td>
            <td>
                <span class="badge ${tech.isAvailable ? 'bg-success' : 'bg-warning'}">
                    ${tech.isAvailable ? 'متاح' : 'مشغول'}
                </span>
            </td>
        </tr>
    `).join('');
}

// Update main inventory table
async function updateInventoryTable() {
    const inventory = await fetchData('/api/inventory');
    const tbody = document.querySelector('#inventoryTable tbody');
    
    if (!inventory) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    tbody.innerHTML = inventory.map(item => `
        <tr>
            <td>${item.itemId}</td>
            <td>${item.name}</td>
            <td>${item.category}</td>
            <td>${item.quantity} ${item.unit || 'قطعة'}</td>
            <td>${item.price.toFixed(2)} ريال</td>
        </tr>
    `).join('');
}

// Update main orders table
async function updateOrdersTable() {
    const orders = await fetchData('/api/orders');
    const tbody = document.querySelector('#ordersTable tbody');
    
    if (!orders) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">خطأ في تحميل البيانات</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>${order.orderId}</td>
            <td>${order.customerId ? order.customerId.name : '-'}</td>
            <td>${order.type === 'maintenance' ? 'صيانة' : 'تركيب'}</td>
            <td>
                <span class="badge ${getStatusBadgeClass(order.status)}">
                    ${getStatusText(order.status)}
                </span>
            </td>
            <td>${order.totalAmount.toFixed(2)} ريال</td>
            <td>${new Date(order.createdAt).toLocaleDateString('ar-SA')}</td>
        </tr>
    `).join('');
}

// Modify the initDashboard function to include the new tables
function initDashboard() {
    updateStatistics();
    updateRecentCustomers();
    updateRecentOrders();
    updateCustomersTable();
    updateTechniciansTable();
    updateInventoryTable();
    updateOrdersTable();

    // Refresh data every 30 seconds
    setInterval(() => {
        updateStatistics();
        updateRecentCustomers();
        updateRecentOrders();
        updateCustomersTable();
        updateTechniciansTable();
        updateInventoryTable();
        updateOrdersTable();
    }, 30000);
}

// Start the dashboard when the page loads
document.addEventListener('DOMContentLoaded', initDashboard);