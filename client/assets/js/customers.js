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
        $('#saveCustomerBtn').on('click', async (e) => {
            e.preventDefault();
            const form = document.getElementById('addCustomerForm');
            
            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }

            const formData = {
                name: $('#customerName').val(),
                phone: $('#customerPhone').val(),
                email: $('#customerEmail').val() || null,
                address: $('#customerAddress').val(),
                type: $('#customerType').val(),
                notes: $('#customerNotes').val() || null
            };

            if (formData.type === 'company') {
                formData.companyRegNumber = $('#companyRegNumber').val();
            }

            try {
                const response = await fetch(`${this.apiBaseUrl}/customers`, {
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
                
                // Show success message
                utils.showToast('تم إضافة العميل بنجاح', 'success');
                
                // Reset and close form
                $('#addCustomerModal').modal('hide');
                form.reset();
                form.classList.remove('was-validated');
                
                // Refresh table
                this.refreshTable();

            } catch (error) {
                console.error('Error:', error);
                utils.showToast('حدث خطأ أثناء إضافة العميل', 'error');
            }
        });

        // Handle company registration field visibility
        $('#customerType').on('change', function() {
            $('.company-field').toggleClass('d-none', $(this).val() !== 'company');
            $('#companyRegNumber').prop('required', $(this).val() === 'company');
        });
    },

    refreshTable: function() {
        if (this.customersTable) {
            this.customersTable.ajax.reload();
        }
    }
};

// Initialize customer management when DOM is ready
$(document).ready(function() {
    customerManagement.init();
});
