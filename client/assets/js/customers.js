// Customer Management Script

const customerManagement = {
    customersTable: null,
    apiBaseUrl: 'http://localhost:3000',

    // Initialize customer management functionality
    init: async function() {
        await this.loadCustomers();
        this.initFormValidation();
        this.initEventListeners();
        this.setupCustomerTypeToggle();
        this.hideLoadingOverlay();
    },

    // Hide loading overlay
    hideLoadingOverlay: function() {
        $('#loadingOverlay').fadeOut();
    },

    // Load customers from API
    loadCustomers: async function() {
        try {
            utils.showLoading();
            const response = await fetch(`${this.apiBaseUrl}/customers`);
            if (!response.ok) throw new Error('Failed to fetch customers');
            
            const customers = await response.json();
            this.initDataTable(customers);
        } catch (error) {
            console.error('Error loading customers:', error);
            utils.showToast('حدث خطأ أثناء تحميل بيانات العملاء', 'danger');
        } finally {
            utils.hideLoading();
        }
    },

    // Initialize DataTable with Arabic language support
    initDataTable: function(customers) {
        const tableData = customers.map(customer => [
            customer._id,
            customer.name,
            `+966${customer.phone}`,
            customer.email || '-',
            customer.address?.street || '-',
            `<span class="badge bg-${customer.type === 'company' ? 'warning' : 'primary'}">${customer.type === 'company' ? 'شركة' : 'فرد'}</span>`,
            this.generateActionButtons()
        ]);

        this.customersTable = $('#customersTable').DataTable({
            language: {
                url: 'https://cdn.datatables.net/plug-ins/1.13.6/i18n/ar.json'
            },
            data: tableData,
            dom: "<'row'<'col-sm-12'tr>>" +
                 "<'row'<'col-sm-12 col-md-5'i><'col-sm-12 col-md-7'p>>",
            lengthChange: false,
            searching: true,
            ordering: true,
            info: true,
            paging: true,
            pageLength: 10,
            responsive: true,
            createdRow: function(row, data) {
                $(row).attr('id', 'customer-' + data[0]);
            }
        });

        // Add search functionality
        $('#searchCustomer').on('keyup', (e) => {
            this.customersTable.search(e.target.value).draw();
        });

        // Add customer type filter
        $('#customerTypeFilter').on('change', (e) => {
            const filterValue = e.target.value;
            this.customersTable.column(5).search(filterValue).draw();
        });
    },

    // Initialize form validation
    initFormValidation: function() {
        const forms = document.querySelectorAll('.needs-validation');
        forms.forEach(form => {
            form.addEventListener('submit', event => {
                if (!form.checkValidity()) {
                    event.preventDefault();
                    event.stopPropagation();
                }
                form.classList.add('was-validated');
            });
        });
    },

    // Initialize Bootstrap tooltips
    initTooltips: function() {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl));
    },

    // Setup event listeners
    initEventListeners: function() {
        // Add Customer Form Submit
        $('#saveCustomerBtn').on('click', () => this.handleAddCustomer());

        // Edit Customer Button Click
        $('#customersTable').on('click', '.edit-customer', (e) => {
            e.preventDefault();
            const row = $(e.currentTarget).closest('tr');
            const data = this.customersTable.row(row).data();
            if (data) {
                $('#editCustomerId').val(data[0]);
                $('#editCustomerName').val(data[1]);
                $('#editCustomerPhone').val(data[2].replace('+966', ''));
                $('#editCustomerEmail').val(data[3] === '-' ? '' : data[3]);
                $('#editCustomerAddress').val(data[4]);
                $('#editCustomerType').val($(data[5]).text()).trigger('change');
                $('#editCustomerModal').modal('show');
            }
        });

        // Delete Customer Button Click
        $('#customersTable').on('click', '.delete-customer', (e) => {
            e.preventDefault();
            const row = $(e.currentTarget).closest('tr');
            const data = this.customersTable.row(row).data();
            if (data) {
                $('#deleteCustomerId').val(data[0]);
                $('#deleteCustomerName').text(data[1]);
                $('#deleteCustomerModal').modal('show');
            }
        });

        // View Customer Details Button Click
        $('#customersTable').on('click', '.view-customer', (e) => {
            e.preventDefault();
            const row = $(e.currentTarget).closest('tr');
            const data = this.customersTable.row(row).data();
            if (data) {
                $('#viewCustomerId').text(data[0]);
                $('#viewCustomerName').text(data[1]);
                $('#viewCustomerPhone').text(data[2]);
                $('#viewCustomerEmail').text(data[3]);
                $('#viewCustomerAddress').text(data[4]);
                $('#viewCustomerType').html(data[5]);
                $('#viewCustomerModal').modal('show');
            }
        });

        // Update Customer Button Click
        $('#updateCustomerBtn').on('click', () => this.handleEditCustomerSubmit());

        // Confirm Delete Button Click
        $('#confirmDeleteBtn').on('click', () => this.handleDeleteCustomerConfirm());
    },

    // Toggle company registration field based on customer type
    setupCustomerTypeToggle: function() {
        $('#customerType, #editCustomerType').on('change', function() {
            const isCompany = this.value === 'شركة';
            const fieldClass = this.id === 'customerType' ? '.company-field' : '.edit-company-field';
            $(fieldClass)[isCompany ? 'removeClass' : 'addClass']('d-none');
            $(`#${this.id === 'customerType' ? '' : 'edit'}companyRegNumber`)
                .prop('required', isCompany);
        });
    },

    // Get form data as object
    getFormData: function(formId) {
        const form = document.getElementById(formId);
        return Object.fromEntries(new FormData(form).entries());
    },

    // Reset form
    resetForm: function(formId) {
        const form = document.getElementById(formId);
        form.reset();
        form.classList.remove('was-validated');
    },

    // Handle adding new customer
    handleAddCustomer: async function() {
        const form = document.getElementById('addCustomerForm');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        try {
            utils.showLoading();
            const formData = this.getFormData('addCustomerForm');
            
            const customerData = {
                name: formData.customerName,
                phone: formData.customerPhone,
                email: formData.customerEmail,
                address: { street: formData.customerAddress },
                type: formData.customerType === 'شركة' ? 'company' : 'individual',
                companyDetails: formData.customerType === 'شركة' ? {
                    registrationNumber: formData.companyRegNumber
                } : undefined
            };

            const response = await fetch(`${this.apiBaseUrl}/customers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(customerData)
            });

            if (!response.ok) throw new Error('Failed to add customer');
            const newCustomer = await response.json();

            this.customersTable.row.add([
                newCustomer._id,
                newCustomer.name,
                `+966${newCustomer.phone}`,
                newCustomer.email || '-',
                newCustomer.address?.street || '-',
                `<span class="badge bg-${newCustomer.type === 'company' ? 'warning' : 'primary'}">${newCustomer.type === 'company' ? 'شركة' : 'فرد'}</span>`,
                this.generateActionButtons()
            ]).draw();

            $('#addCustomerModal').modal('hide');
            this.resetForm('addCustomerForm');
            utils.showToast('تم إضافة العميل بنجاح', 'success');
        } catch (error) {
            utils.showToast('حدث خطأ أثناء إضافة العميل', 'danger');
            console.error('Error adding customer:', error);
        } finally {
            utils.hideLoading();
        }
    },

    // Generate action buttons HTML
    generateActionButtons: function() {
        return `
            <div class="btn-group">
                <button type="button" class="btn btn-sm btn-outline-primary view-customer" data-bs-toggle="tooltip" title="عرض التفاصيل">
                    <i class="bi bi-eye"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-success edit-customer" data-bs-toggle="tooltip" title="تعديل">
                    <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger delete-customer" data-bs-toggle="tooltip" title="حذف">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `;
    },

    // Handle edit customer button click
    handleEditCustomerClick: function(event) {
        const row = this.customersTable.row($(event.currentTarget).closest('tr'));
        const data = row.data();

        $('#editCustomerId').val(data[0]);
        $('#editCustomerName').val(data[1]);
        $('#editCustomerPhone').val(data[2].replace('+966', ''));
        $('#editCustomerEmail').val(data[3] === '-' ? '' : data[3]);
        $('#editCustomerAddress').val(data[4]);
        $('#editCustomerType').val($(data[5]).text()).trigger('change');

        $('#editCustomerModal').modal('show');
    },

    // Handle edit customer form submit
    handleEditCustomerSubmit: async function() {
        const form = document.getElementById('editCustomerForm');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        try {
            utils.showLoading();
            const formData = this.getFormData('editCustomerForm');
            const customerId = formData.editCustomerId;

            const customerData = {
                name: formData.editCustomerName,
                phone: formData.editCustomerPhone,
                email: formData.editCustomerEmail,
                address: { street: formData.editCustomerAddress },
                type: formData.editCustomerType === 'شركة' ? 'company' : 'individual',
                companyDetails: formData.editCustomerType === 'شركة' ? {
                    registrationNumber: formData.editCompanyRegNumber
                } : undefined
            };

            const response = await fetch(`${this.apiBaseUrl}/customers/${customerId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(customerData)
            });

            if (!response.ok) throw new Error('Failed to update customer');
            const updatedCustomer = await response.json();

            const row = this.customersTable.row($(`#customer-${customerId}`).closest('tr'));
            row.data([
                updatedCustomer._id,
                updatedCustomer.name,
                `+966${updatedCustomer.phone}`,
                updatedCustomer.email || '-',
                updatedCustomer.address?.street || '-',
                `<span class="badge bg-${updatedCustomer.type === 'company' ? 'warning' : 'primary'}">${updatedCustomer.type === 'company' ? 'شركة' : 'فرد'}</span>`,
                this.generateActionButtons()
            ]).draw();

            $('#editCustomerModal').modal('hide');
            this.resetForm('editCustomerForm');
            utils.showToast('تم تحديث بيانات العميل بنجاح', 'success');
        } catch (error) {
            utils.showToast('حدث خطأ أثناء تحديث بيانات العميل', 'danger');
            console.error('Error updating customer:', error);
        } finally {
            utils.hideLoading();
        }
    },

    // Handle delete customer button click
    handleDeleteCustomerClick: function(event) {
        const row = this.customersTable.row($(event.currentTarget).closest('tr'));
        const data = row.data();

        $('#deleteCustomerId').val(data[0]);
        $('#deleteCustomerName').text(data[1]);
        $('#deleteCustomerModal').modal('show');
    },

    // Handle delete customer confirmation
    handleDeleteCustomerConfirm: async function() {
        const customerId = $('#deleteCustomerId').val();
        try {
            utils.showLoading();
            
            const response = await fetch(`${this.apiBaseUrl}/customers/${customerId}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Failed to delete customer');

            this.customersTable
                .row($(`#customer-${customerId}`).closest('tr'))
                .remove()
                .draw();

            $('#deleteCustomerModal').modal('hide');
            utils.showToast('تم حذف العميل بنجاح', 'success');
        } catch (error) {
            utils.showToast('حدث خطأ أثناء حذف العميل', 'danger');
            console.error('Error deleting customer:', error);
        } finally {
            utils.hideLoading();
        }
    },

    // Handle view customer details button click
    handleViewCustomerClick: function(event) {
        const row = this.customersTable.row($(event.currentTarget).closest('tr'));
        const data = row.data();

        $('#viewCustomerId').text(data[0]);
        $('#viewCustomerName').text(data[1]);
        $('#viewCustomerPhone').text(data[2]);
        $('#viewCustomerEmail').text(data[3]);
        $('#viewCustomerAddress').text(data[4]);
        $('#viewCustomerType').html(data[5]);

        $('#viewCustomerModal').modal('show');
    }
};

// Initialize customer management when DOM is ready
$(document).ready(function() {
    customerManagement.init();
});
