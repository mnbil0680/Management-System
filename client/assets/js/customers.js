const customerManagement = {
    customersTable: null,
    apiBaseUrl: 'http://localhost:3000',

    init: async function() {
        await this.loadCustomers();
        this.initEventListeners();
        this.setupCustomerTypeToggle();
    },

    loadCustomers: async function() {
        try {
            utils.showLoading();
            const response = await fetch(`${this.apiBaseUrl}/customers`);
            if (!response.ok) {
                throw new Error('Failed to fetch customers');
            }
            const customers = await response.json();
            this.initDataTable(customers);
            this.updateCustomerStats(customers);
        } catch (error) {
            console.error('Error:', error);
            utils.showToast('حدث خطأ أثناء تحميل بيانات العملاء', 'error');
        } finally {
            utils.hideLoading();
        }
    },

    initDataTable: function(customers) {
        if (this.customersTable) {
            this.customersTable.destroy();
        }

        this.customersTable = $('#customersTable').DataTable({
            data: customers,
            columns: [
                { data: 'customerId' },
                { data: 'name' },
                { 
                    data: 'phone',
                    render: data => data ? data : '-'
                },
                { 
                    data: 'email',
                    render: data => data || '-'
                },
                { 
                    data: 'address',
                    render: data => data ? `${data.street || ''}, ${data.city || ''}, ${data.district || ''}`.replace(/(^[, ]+)|([, ]+$)/g, '') : '-'
                },
                { 
                    data: 'type',
                    render: data => `<span class="badge bg-${data === 'company' ? 'info' : 'primary'}">${data === 'company' ? 'شركة' : 'فرد'}</span>`
                },
                {
                    data: null,
                    orderable: false,
                    render: function(data) {
                        return `
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-link text-primary view-customer" data-id="${data._id}">
                                    <i class="bi bi-eye"></i>
                                </button>
                                <button class="btn btn-link text-success edit-customer" data-id="${data._id}">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-link text-danger delete-customer" data-id="${data._id}">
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
    },

    updateCustomerStats: function(customers) {
        const totalCustomers = customers.length;
        const newCustomersThisMonth = customers.filter(c => {
            const createdDate = new Date(c.createdAt);
            const now = new Date();
            return createdDate.getMonth() === now.getMonth() && 
                   createdDate.getFullYear() === now.getFullYear();
        }).length;
        const individualCustomers = customers.filter(c => c.type === 'individual').length;
        const companyCustomers = customers.filter(c => c.type === 'company').length;

        // Update stats in the UI
        $('.counter-value').each(function() {
            const $this = $(this);
            if ($this.closest('.card').find('.text-muted').text().includes('إجمالي')) {
                $this.text(totalCustomers);
            } else if ($this.closest('.card').find('.text-muted').text().includes('جدد')) {
                $this.text(newCustomersThisMonth);
            } else if ($this.closest('.card').find('.text-muted').text().includes('أفراد')) {
                $this.text(individualCustomers);
            } else if ($this.closest('.card').find('.text-muted').text().includes('شركات')) {
                $this.text(companyCustomers);
            }
        });
    },

    initEventListeners: function() {
        $('#addCustomerForm').on('submit', (e) => {
            e.preventDefault();
            this.addCustomer();
        });

        $('#editCustomerForm').on('submit', (e) => {
            e.preventDefault();
            this.updateCustomer();
        });

        this.initTableEventListeners();
    },

    initTableEventListeners: function() {
        $('#customersTable').on('click', '.view-customer', (e) => {
            const id = $(e.currentTarget).data('id');
            this.viewCustomer(id);
        });

        $('#customersTable').on('click', '.edit-customer', (e) => {
            const id = $(e.currentTarget).data('id');
            this.editCustomer(id);
        });

        $('#customersTable').on('click', '.delete-customer', (e) => {
            const id = $(e.currentTarget).data('id');
            this.deleteCustomer(id);
        });
    },

    addCustomer: async function() {
        try {
            const formData = new FormData($('#addCustomerForm')[0]);
            const customerData = Object.fromEntries(formData.entries());

            const response = await fetch(`${this.apiBaseUrl}/customers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customerData)
            });

            if (!response.ok) throw new Error('Failed to add customer');

            utils.showToast('تم إضافة العميل بنجاح', 'success');
            $('#addCustomerModal').modal('hide');
            this.loadCustomers();
        } catch (error) {
            utils.showToast('حدث خطأ أثناء إضافة العميل', 'error');
        }
    },

    viewCustomer: async function(id) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/customers/${id}`);
            if (!response.ok) throw new Error('Failed to fetch customer details');
            
            const customer = await response.json();
            this.populateViewModal(customer);
            $('#viewCustomerModal').modal('show');
        } catch (error) {
            utils.showToast('حدث خطأ أثناء تحميل بيانات العميل', 'error');
        }
    },

    editCustomer: async function(id) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/customers/${id}`);
            if (!response.ok) throw new Error('Failed to fetch customer details');
            
            const customer = await response.json();
            this.populateEditModal(customer);
            $('#editCustomerModal').modal('show');
        } catch (error) {
            utils.showToast('حدث خطأ أثناء تحميل بيانات العميل', 'error');
        }
    },

    updateCustomer: async function() {
        try {
            const id = $('#editCustomerId').val();
            const formData = new FormData($('#editCustomerForm')[0]);
            const customerData = Object.fromEntries(formData.entries());

            const response = await fetch(`${this.apiBaseUrl}/customers/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customerData)
            });

            if (!response.ok) throw new Error('Failed to update customer');

            utils.showToast('تم تحديث بيانات العميل بنجاح', 'success');
            $('#editCustomerModal').modal('hide');
            this.loadCustomers();
        } catch (error) {
            utils.showToast('حدث خطأ أثناء تحديث بيانات العميل', 'error');
        }
    },

    deleteCustomer: async function(id) {
        if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;

        try {
            const response = await fetch(`${this.apiBaseUrl}/customers/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete customer');

            utils.showToast('تم حذف العميل بنجاح', 'success');
            this.loadCustomers();
        } catch (error) {
            utils.showToast('حدث خطأ أثناء حذف العميل', 'error');
        }
    },

    populateViewModal: function(customer) {
        $('#viewCustomerId').text(customer._id);
        $('#viewCustomerName').text(customer.name);
        $('#viewCustomerPhone').text(`+966${customer.phone}`);
        $('#viewCustomerEmail').text(customer.email || '-');
        $('#viewCustomerAddress').text(customer.address);
        $('#viewCustomerType').html(
            `<span class="badge bg-${customer.type === 'company' ? 'info' : 'primary'}">
                ${customer.type === 'company' ? 'شركة' : 'فرد'}
            </span>`
        );
    },

    populateEditModal: function(customer) {
        $('#editCustomerId').val(customer._id);
        $('#editCustomerName').val(customer.name);
        $('#editCustomerPhone').val(customer.phone);
        $('#editCustomerEmail').val(customer.email);
        $('#editCustomerAddress').val(customer.address);
        $('#editCustomerType').val(customer.type);
        
        // Toggle company fields if needed
        this.toggleCompanyFields($('#editCustomerType'));
    },

    setupCustomerTypeToggle: function() {
        $('#customerType, #editCustomerType').on('change', function() {
            const companyFields = $(this).closest('form').find('.company-field');
            companyFields.toggleClass('d-none', $(this).val() !== 'company');
        });
    },

    toggleCompanyFields: function($select) {
        const companyFields = $select.closest('form').find('.company-field');
        companyFields.toggleClass('d-none', $select.val() !== 'company');
    }
};

// Initialize when document is ready
$(document).ready(() => {
    customerManagement.init();
});