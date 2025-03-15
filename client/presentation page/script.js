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
function initDashboard() {
    updateStatistics();
    updateRecentCustomers();
    updateRecentOrders();

    // Refresh data every 30 seconds
    setInterval(() => {
        updateStatistics();
        updateRecentCustomers();
        updateRecentOrders();
    }, 30000);
}

// Start the dashboard when the page loads
document.addEventListener('DOMContentLoaded', initDashboard);