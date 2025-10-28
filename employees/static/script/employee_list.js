document.addEventListener('DOMContentLoaded', () => {
    const filterBox = document.getElementById('filterBox');
    const filterForm = document.getElementById('filterForm');
    const employeeList = document.getElementById('employeeList');


    // Event delegation for dynamically loaded employee names
    document.addEventListener('click', (event) => {
        if (event.target.classList.contains('employee-name') || 
            event.target.closest('.employee-name')) {
            event.preventDefault();
            
            const employeeNameElement = event.target.classList.contains('employee-name') 
                ? event.target 
                : event.target.closest('.employee-name');
            
            const uuid = employeeNameElement.getAttribute("data-uuid");
            
            if (uuid) {
                fetchEmployeeDetails(uuid);
            } else {
                console.error('No UUID found for employee');
            }
        }
    });

    // Filter Process
    async function fetchEmployee(params = "") {
        try {
            const response = await fetch(`/dashboard/filter_employee/?${params}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();

            let html = "";

            if (!data.employees || data.employees.length === 0) {
                html = `<tr><td colspan="6" class="text-center">No Employees Found!</td></tr>`;
            } else {
                data.employees.forEach(emp => {
                    html += `
                        <tr>
                            <td>${emp.id}</td>
                            <td>
                                <div class="d-flex align-items-center">
                                    <img src="${emp.profile_photo}" 
                                         alt="Profile Picture"
                                         class="employee-photo">
                                    <a href="#" class="employee-name ms-2"
                                       data-uuid="${emp.uuid}"
                                       data-bs-toggle="modal" 
                                       data-bs-target="#employeeDetailsModalUnique">
                                        ${emp.name}
                                    </a>
                                </div>
                            </td>
                            <td>${emp.nickname}</td>
                            <td>${emp.email}</td>
                            <td>${emp.role}</td>
                            <td>
                                ${emp.is_active 
                                    ? '<span class="badge bg-success">Active</span>' 
                                    : '<span class="badge bg-danger">Inactive</span>'}
                            </td>
                            <td>
                                <div class="d-flex flex-wrap gap-2">
                                    <a href="/edit-employee/${emp.uuid}/" class="btn btn-primary btn-sm">
                                        <i class="fas fa-edit"></i> Edit
                                    </a>
                                    ${emp.is_active 
                                        ? `<a href="#" class="btn btn-danger btn-sm" 
                                            data-bs-toggle="modal" 
                                            data-bs-target="#deleteModal" 
                                            data-delete-url="/delete-employee/${emp.uuid}/">
                                            <i class="fas fa-user-slash"></i> Deactivate
                                        </a>`
                                        : `<a href="#" class="btn btn-success btn-sm" 
                                            data-bs-toggle="modal" 
                                            data-bs-target="#activateModal" 
                                            data-activate-url="/activate-employee/${emp.uuid}/">
                                            <i class="fas fa-user-check"></i> Activate
                                        </a>`}
                                </div>
                            </td>
                        </tr>
                    `;
                });
            }
            employeeList.innerHTML = html;
            
        } catch(error) {
            console.error("Error Fetching Employee: ", error);
            employeeList.innerHTML = `<tr><td colspan="6" class="text-center text-danger">Error Loading Employees</td></tr>`;
        }
    }

    // Fetch employee details function
    async function fetchEmployeeDetails(uuid) {
        try {
            
            const response = await fetch(`/get_employee_details/${uuid}/`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                console.error('Employee not found:', data.error);
                alert('Employee not found');
                return;
            }
            
            populateEmployeeModal(data);
            
        } catch (error) {
            console.error('Error fetching employee details:', error);
            alert('Error loading employee details. Please check console for details.');
        }
    }

    function populateEmployeeModal(data) {
        
        // Populate basic employee details
        document.getElementById("employee-name").innerText = data.name || "N/A";
        document.getElementById("employee-email").innerText = data.email || "N/A";
        document.getElementById("employee-role").innerText = data.role || "N/A";
        document.getElementById("employee-joining-date").innerText = data.date_of_joining || "N/A";
        document.getElementById("employee-profile-pic").src = data.profile_pic || "/static/default-profile.png";
        document.getElementById("employee-phone").innerText = data.phone || "N/A";
        document.getElementById("employee-emergency-contact").innerText = data.emergency_contact || "N/A";
        document.getElementById("employee-pan-no").innerText = data.pan_no || "N/A";
        document.getElementById("employee-aadhaar-no").innerText = data.aadhaar_no || "N/A";
        document.getElementById("employee-bank-account-no").innerText = data.bank_account_no || "N/A";
        document.getElementById("employee-experience").innerText = data.experience || "N/A";

        // Leave balance
        document.getElementById("casual-leave-balance").innerText = data.casual_leave_balance;
        document.getElementById("sick-leave-balance").innerText = data.sick_leave_balance;

        // Populate attendance records
        const attendanceTable = document.getElementById("attendance-records");
        attendanceTable.innerHTML = '';

        if (data.attendance && data.attendance.length > 0) {
        let row = ''
        data.attendance.forEach((record) => {
            if (record.leave_category) {
                row = `<tr class='table-danger'>
                <td>${record.date}</td>
                <td colspan='6'>${record.leave_category} Leave</td>
                </tr>`
            } else if (record.government_holiday && record.government_holiday.length > 0) {
                // Access the first element of the array
                const holiday = record.government_holiday[0];
                row = `<tr class='table-danger'>
                <td>${record.date}</td>
                <td colspan='6'>${holiday.title}</td>
                </tr>`
            } else {
                        row = `<tr>
                        <td style="font-size: .9rem !important;">${record.date}</td>
                        <td style="font-size: .9rem !important;">${formatToIndianTime(record.morning_login_time)}</td>
                        <td style="font-size: .9rem !important;">${formatToIndianTime(record.morning_logout_time)}</td>
                        <td style="font-size: .9rem !important;">${formatToIndianTime(record.afternoon_login_time)}</td>
                        <td style="font-size: .9rem !important;">${formatToIndianTime(record.afternoon_logout_time)}</td>                                 
                        <td style="font-size: .9rem !important;">${record.total_duration}</td>
                        <td style="font-size: .9rem !important;">${record.permission_start_time || record.permission_end_time}</td>
                    </tr>`;
                }
                attendanceTable.innerHTML += row;
            });
        } else {
            attendanceTable.innerHTML = '<tr><td colspan="7" class="text-center">No attendance records found</td></tr>';
        }

        // Update document buttons
        const updateDocumentButton = (containerId, url) => {
            const container = document.getElementById(containerId);
            if (url && url !== 'None' && url !== 'null') {
                container.style.display = 'block';
                const button = container.querySelector('button');
                button.onclick = () => {
                    window.open(url, '_blank');
                };
            } else {
                container.style.display = 'none';
            }
        };

        updateDocumentButton('pan-document-container', data.pan_document);
        updateDocumentButton('aadhaar-document-container', data.aadhaar_document);
        updateDocumentButton('additional-document-container', data.additional_document);

        // Initialize year dropdown if not already done
        initializeYearDropdown();

        // Show modal
        const modalElement = document.getElementById('employeeDetailsModalUnique');
        const modal = new bootstrap.Modal(modalElement);
        modal.show();

        // Clean up modal backdrop on close
        modalElement.addEventListener('hidden.bs.modal', () => {
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
        });
    }

    function initializeYearDropdown() {
        const yearDropdown = document.getElementById('filter-year');
        // Only initialize if not already populated
        if (yearDropdown.children.length <= 1) {
            const currentYear = new Date().getFullYear();
            for (let year = currentYear; year >= currentYear - 10; year--) {
                const option = document.createElement('option');
                option.value = year;
                option.textContent = year;
                yearDropdown.appendChild(option);
            }
        }
    }

    function filterAttendanceRecords() {
        const selectedMonth = document.getElementById('filter-month').value;
        const selectedYear = document.getElementById('filter-year').value;

        const rows = document.querySelectorAll('#attendance-records tr');
        let visibleCount = 0;
        
        rows.forEach(row => {
            const dateCell = row.children[0];
            if (dateCell && dateCell.textContent) {
                const dateText = dateCell.textContent.trim();
                const dateParts = dateText.split('-');
                
                let year, month;
                if (dateParts[0].length === 4) {
                    // Format: YYYY-MM-DD
                    year = dateParts[0];
                    month = dateParts[1];
                } else {
                    // Format: DD-MM-YYYY
                    year = dateParts[2];
                    month = dateParts[1];
                }

                const monthMatch = !selectedMonth || month === selectedMonth;
                const yearMatch = !selectedYear || year === selectedYear;

                if (monthMatch && yearMatch) {
                    row.style.display = '';
                    visibleCount++;
                } else {
                    row.style.display = 'none';
                }
            }
        });

        // Show message if no records match filter
        const attendanceTable = document.getElementById('attendance-records');
        if (visibleCount === 0 && rows.length > 0) {
            if (!attendanceTable.querySelector('.no-records-message')) {
                const messageRow = `<tr class="no-records-message"><td colspan="6" class="text-center">No records match the selected filter</td></tr>`;
                attendanceTable.innerHTML += messageRow;
            }
        } else {
            const messageRow = attendanceTable.querySelector('.no-records-message');
            if (messageRow) {
                messageRow.remove();
            }
        }
    }

    // Initialize event listeners for filters
    document.getElementById('filter-month')?.addEventListener('change', filterAttendanceRecords);
    document.getElementById('filter-year')?.addEventListener('change', filterAttendanceRecords);

    // Display the applied filter
    if (filterForm) {
        filterForm.addEventListener('submit', async(e) => {
            e.preventDefault();
            const params = new URLSearchParams(new FormData(filterForm)).toString();
            await fetchEmployee(params);
        });
    }

    // Initial fetch of employees
    fetchEmployee();

    function formatToIndianTime(timeStr) {
        if (!timeStr || timeStr === 'N/A') return 'N/A';

        // Conver "HH:MM:SS" to a Date object of IST
        const [hours, minutes, seconds] = timeStr.split(':');
        const date = new Date();
        date.setHours(hours, minutes, seconds || 0);

        // Format to 12 hour time (AM/PM) in Indian timezone
        return date.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Asia/Kolkata'
        });
    }
    
    const filterBtn = document.getElementById("filterBtn");
    const closeBtn = document.querySelector('.close-btn');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            filterBox.classList.add('d-none');
            filterBox.classList.remove('active');

            // When filter box is closed -> reset the form and show all the employees
            if (filterForm) {
                filterForm.reset();
            }
            fetchEmployee();
        });
    }

    if (filterBtn) {
        filterBtn.addEventListener('click', () => {
            filterBox.classList.remove('d-none');
            filterBox.classList.add('active');
        });
    }

});