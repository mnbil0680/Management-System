// Customer Management Script

const customerManagement = {
    customersTable: null,

    // Initialize customer management functionality
    init: function() {
        this.initDataTable();
        this.initFormValidation();
        this.initEventListeners();
        this.setupCustomerTypeToggle();
        this.hideLoadingOverlay();
    },

    // Hide loading overlay
    hideLoadingOverlay: function() {
        $('#loadingOverlay').fadeOut();
    },

    // Initialize DataTable with Arabic language support
    initDataTable: function() {
        this.customersTable = $('#customersTable').DataTable({
            language: {
                url: 'https://cdn.datatables.net/plug-ins/1.13.6/i18n/ar.json'
            },
            dom: "<'row'<'col-sm-12'tr>>" +
                 "<'row'<'col-sm-12 col-md-5'i><'col-sm-12 col-md-7'p>>",
            lengthChange: false,
            searching: true,
            ordering: true,
            info: true,
            paging: true,
            pageLength: 10,
            responsive: true,
            createdRow: function(row, data, dataIndex) {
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
            const customerData = this.getFormData('addCustomerForm');
            
            // Add new row to DataTable
            this.customersTable.row.add([
                this.customersTable.data().length + 1001,
                customerData.customerName,
                customerData.customerPhone,
                customerData.customerEmail || '-',
                customerData.customerAddress,
                `<span class="badge bg-${customerData.customerType === 'شركة' ? 'warning' : 'primary'}">${customerData.customerType}</span>`,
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
            const customerData = this.getFormData('editCustomerForm');
            
            const row = this.customersTable.row($(`#customer-${customerData.customerId}`).closest('tr'));
            row.data([
                customerData.editCustomerId,
                customerData.editCustomerName,
                customerData.editCustomerPhone,
                customerData.editCustomerEmail || '-',
                customerData.editCustomerAddress,
                `<span class="badge bg-${customerData.editCustomerType === 'شركة' ? 'warning' : 'primary'}">${customerData.editCustomerType}</span>`,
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


    // تهيئة DataTables
    $(document).ready(function() {
        // إخفاء مؤشر التحميل بعد اكتمال تحميل الصفحة
        $('#loadingOverlay').fadeOut();
        
        // تهيئة جدول العملاء
        var customersTable = $('#customersTable').DataTable({
            language: {
                url: 'https://cdn.datatables.net/plug-ins/1.13.6/i18n/ar.json',
            },
            dom: "<'row'<'col-sm-12'tr>>" +
                 "<'row'<'col-sm-12 col-md-5'i><'col-sm-12 col-md-7'p>>",
            lengthChange: false,
            searching: false,
            ordering: true,
            info: true,
            paging: true,
            pageLength: 10,
            responsive: true
        });
        
        // تفعيل tooltips
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'))
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl)
        });
        
        // إظهار/إخفاء حقل السجل التجاري حسب نوع العميل
        $('#customerType').change(function() {
            if ($(this).val() === 'شركة') {
                $('.company-field').removeClass('d-none');
            } else {
                $('.company-field').addClass('d-none');
            }
        });
        
        $('#editCustomerType').change(function() {
            if ($(this).val() === 'شركة') {
                $('.edit-company-field').removeClass('d-none');
            } else {
                $('.edit-company-field').addClass('d-none');
            }
        });
        
        // تطبيق التحقق من صحة النموذج
        (function () {
            'use strict'
            
            // استهداف جميع النماذج التي تحتوي على الفئة needs-validation
            var forms = document.querySelectorAll('.needs-validation')
            
            // حلقة لمنع الإرسال وتطبيق التحقق
            Array.prototype.slice.call(forms)
                .forEach(function (form) {
                    form.addEventListener('submit', function (event) {
                        if (!form.checkValidity()) {
                            event.preventDefault()
                            event.stopPropagation()
                        }
                        
                        form.classList.add('was-validated')
                    }, false)
                })
        })();
        
        // حدث النقر على زر حفظ العميل الجديد
        $('#saveCustomerBtn').click(function() {
            var form = document.getElementById('addCustomerForm');
            if (form.checkValidity()) {
                // هنا يتم إرسال البيانات إلى الخادم
                // للتبسيط، سنقوم بإغلاق النافذة المنبثقة وعرض رسالة نجاح
                $('#addCustomerModal').modal('hide');
                
                // إظهار رسالة نجاح (يمكن استخدام مكتبة toastr أو أي مكتبة أخرى)
                alert('تم إضافة العميل بنجاح');
                
                // إعادة تعيين النموذج
                form.reset();
                form.classList.remove('was-validated');
            } else {
                form.classList.add('was-validated');
            }
        });
        
        // تطبيق البحث على الجدول
        $('#searchCustomer').on('keyup', function() {
            customersTable.search(this.value).draw();
        });
        
        // تطبيق فلتر نوع العميل
        $('#customerTypeFilter').on('change', function() {
            var filterValue = $(this).val();
            customersTable.column(5).search(filterValue).draw();
        });
    });

document.getElementById('currentYear').textContent = new Date().getFullYear();
