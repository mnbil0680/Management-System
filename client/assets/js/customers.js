const API_BASE_URL = 'http://localhost:3000';

let customersTable;

// Initialize DataTable
async function initializeCustomersTable() {
    const customers = await fetchData('/customers');
    if (!customers) return;

    customersTable = new DataTable('#customersTable', {
        data: customers,
        columns: [
            { 
                data: null,
                render: function(data) {
                    return `
                        <div class="d-flex align-items-center">
                            <div class="avatar-initial rounded-circle bg-light-primary me-2">
                                ${data.name.charAt(0)}
                            </div>
                            <div>
                                <div class="fw-medium">${data.name}</div>
                                <small class="text-muted">${formatDate(data.createdAt)}</small>
                            </div>
                        </div>
                    `;
                }
            },
            { 
                data: 'phone',
                render: function(data) {
                    return `<span dir="ltr">${formatPhoneNumber(data)}</span>`;
                }
            },
            { 
                data: 'address',
                render: function(data) {
                    return data || '-';
                }
            },
            {
                data: 'type',
                render: function(data) {
                    return `
                        <span class="badge ${data === 'company' ? 'bg-info' : 'bg-primary'}">
                            ${data === 'company' ? 'شركة' : 'فرد'}
                        </span>
                    `;
                }
            },
            {
                data: null,
                render: function(data) {
                    return `
                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-primary" onclick="editCustomer(${data._id})">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${data._id})">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    `;
                }
            }
        ],
        language: {
            url: 'https://cdn.datatables.net/plug-ins/1.13.6/i18n/ar.json'
        },
        order: [[0, 'desc']],
        responsive: true
    });
}

// Improved error handling and loading states
async function fetchData(endpoint) {
    try {
        document.querySelectorAll('.loading-indicator').forEach(el => el.classList.remove('d-none'));
        const response = await fetch(`${API_BASE_URL}${endpoint}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Error fetching data from ${endpoint}:`, error);
        showErrorMessage(`فشل في تحميل البيانات: ${error.message}`);
        return null;
    } finally {
        document.querySelectorAll('.loading-indicator').forEach(el => el.classList.add('d-none'));
    }
}

// Enhanced statistics update with error handling
async function updateStatistics() {
    try {
        const [customers, technicians, inventory, orders] = await Promise.all([
            fetchData('/customers'),
            fetchData('/technicians'),
            fetchData('/inventory'),
            fetchData('/orders')
        ]);

        updateStatCard('customerCount', customers?.length || 0);
        updateStatCard('technicianCount', technicians?.length || 0);
        updateStatCard('inventoryCount', inventory?.length || 0);
        updateStatCard('orderCount', orders?.length || 0);
    } catch (error) {
        console.error('Error updating statistics:', error);
        showErrorMessage('فشل في تحديث الإحصائيات');
    }
}

// Helper function to update stat cards with animation
function updateStatCard(elementId, value) {
    const element = document.getElementById(elementId);
    if (!element) return;

    const currentValue = parseInt(element.textContent) || 0;
    animateValue(element, currentValue, value, 500);
}

// Improved recent customers display
async function updateRecentCustomers() {
    const customers = await fetchData('/customers');
    const tbody = document.getElementById('recentCustomers');
    
    if (!customers?.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center py-4">
                    <i class="bi bi-info-circle text-muted me-2"></i>
                    لا يوجد عملاء حاليًا
                </td>
            </tr>`;
        return;
    }

    const recentCustomers = customers
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    tbody.innerHTML = recentCustomers.map(customer => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="avatar-initial rounded-circle bg-light-primary me-2">
                        ${customer.name.charAt(0)}
                    </div>
                    <div>
                        <div class="fw-medium">${customer.name}</div>
                        <small class="text-muted">${formatDate(customer.createdAt)}</small>
                    </div>
                </div>
            </td>
            <td dir="ltr">${formatPhoneNumber(customer.phone)}</td>
            <td>${customer.address || '-'}</td>
            <td>
                <span class="badge ${customer.type === 'company' ? 'bg-info' : 'bg-primary'}">
                    ${customer.type === 'company' ? 'شركة' : 'فرد'}
                </span>
            </td>
        </tr>
    `).join('');
}

// Helper functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatPhoneNumber(phone) {
    return phone ? `+966 ${phone}` : '-';
}

function animateValue(element, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const value = Math.floor(progress * (end - start) + start);
        element.textContent = value;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

function showErrorMessage(message) {
    // Implement your error message display logic here
    console.error(message);
}

// Initialize with improved error handling
function initDashboard() {
    try {
        updateStatistics();
        initializeCustomersTable();

        // Refresh data every 30 seconds
        setInterval(() => {
            updateStatistics();
            const customers = fetchData('/customers').then(data => {
                if (data && customersTable) {
                    customersTable.clear().rows.add(data).draw();
                }
            });
        }, 30000);
    } catch (error) {
        console.error('Dashboard initialization failed:', error);
        showErrorMessage('فشل في تهيئة لوحة المعلومات');
    }
}

// Start the dashboard when the page loads
document.addEventListener('DOMContentLoaded', initDashboard);