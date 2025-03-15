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
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch customers');
            }
            
            const customers = await response.json();
            if (!Array.isArray(customers)) {
                throw new Error('Invalid data format received from server');
            }
            
            this.initDataTable(customers);
        } catch (error) {
            console.error('Error loading customers:', error);
            utils.showToast('حدث خطأ أثناء تحميل بيانات العملاء: ' + error.message, 'danger');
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
        // Add customer form submission
        document.getElementById('saveCustomerBtn').addEventListener('click', async (e) => {
            e.preventDefault();
            
            const form = document.getElementById('addCustomerForm');
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }

            const formData = {
                name: document.getElementById('customerName').value,
                phone: '966' + document.getElementById('customerPhone').value.replace(/^0+/, ''),
                email: document.getElementById('customerEmail').value,
                address: document.getElementById('customerAddress').value,
                type: document.getElementById('customerType').value,
                notes: document.getElementById('customerNotes').value
            };

            if (formData.type === 'company') {
                formData.companyRegNumber = document.getElementById('companyRegNumber').value;
            }

            try {
                const response = await fetch(`${this.apiBaseUrl}/api/customers`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (!response.ok) {
                    throw new Error('Failed to add customer');
                }

                const result = await response.json();
                
                // Close modal and reset form
                const modal = bootstrap.Modal.getInstance(document.getElementById('addCustomerModal'));
                modal.hide();
                form.reset();
                form.classList.remove('was-validated');

                // Show success message
                utils.showToast('تم إضافة العميل بنجاح', 'success');
                
                // Refresh the customers table
                this.loadCustomers();
                
            } catch (error) {
                console.error('Error:', error);
                utils.showToast('حدث خطأ أثناء إضافة العميل', 'error');
            }
        });

        // Show/hide company registration field
        document.getElementById('customerType').addEventListener('change', (e) => {
            const companyField = document.querySelector('.company-field');
            companyField.classList.toggle('d-none', e.target.value !== 'company');
        });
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

    // Store last deleted customer for undo functionality
    lastDeletedCustomer: null,

    // Handle edit customer form submit
    handleEditCustomerSubmit: async function() {
        const form = document.getElementById('editCustomerForm');
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        // Additional validation
        const phone = form.querySelector('#editCustomerPhone').value;
        if (!/^\d{9}$/.test(phone)) {
            utils.showToast('رقم الهاتف يجب أن يتكون من 9 أرقام', 'warning');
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
        const row = this.customersTable.row($(`#customer-${customerId}`).closest('tr'));
        const customerData = row.data();

        // Store customer data for potential undo
        this.lastDeletedCustomer = {
            data: customerData,
            row: row
        };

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
            const undoToast = $(`
                <div class="toast-container position-fixed bottom-0 end-0 p-3">
                    <div class="toast" role="alert" aria-live="assertive" aria-atomic="true">
                        <div class="toast-header">
                            <strong class="me-auto">تم حذف العميل</strong>
                            <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
                        </div>
                        <div class="toast-body">
                            <div class="d-flex justify-content-between align-items-center">
                                <span>تم حذف العميل بنجاح</span>
                                <button class="btn btn-sm btn-link p-0 undo-delete">تراجع</button>
                            </div>
                        </div>
                    </div>
                </div>
            `);

            $('body').append(undoToast);
            const toast = new bootstrap.Toast(undoToast.find('.toast')[0], { delay: 5000 });
            toast.show();

            undoToast.find('.undo-delete').on('click', async () => {
                if (this.lastDeletedCustomer) {
                    try {
                        const response = await fetch(`${this.apiBaseUrl}/customers`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                name: this.lastDeletedCustomer.data[1],
                                phone: this.lastDeletedCustomer.data[2].replace('+966', ''),
                                email: this.lastDeletedCustomer.data[3] === '-' ? '' : this.lastDeletedCustomer.data[3],
                                address: { street: this.lastDeletedCustomer.data[4] },
                                type: $(this.lastDeletedCustomer.data[5]).text() === 'شركة' ? 'company' : 'individual'
                            })
                        });

                        if (!response.ok) throw new Error('Failed to restore customer');
                        const restoredCustomer = await response.json();

                        this.customersTable.row.add([
                            restoredCustomer._id,
                            restoredCustomer.name,
                            `+966${restoredCustomer.phone}`,
                            restoredCustomer.email || '-',
                            restoredCustomer.address?.street || '-',
                            `<span class="badge bg-${restoredCustomer.type === 'company' ? 'warning' : 'primary'}">${restoredCustomer.type === 'company' ? 'شركة' : 'فرد'}</span>`,
                            this.generateActionButtons()
                        ]).draw();

                        utils.showToast('تم استعادة العميل بنجاح', 'success');
                        this.lastDeletedCustomer = null;
                        toast.hide();
                        undoToast.remove();
                    } catch (error) {
                        console.error('Error restoring customer:', error);
                        utils.showToast('حدث خطأ أثناء استعادة العميل', 'danger');
                    }
                }
            });

            undoToast.on('hidden.bs.toast', () => {
                undoToast.remove();
                this.lastDeletedCustomer = null;
            });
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
