document.addEventListener('DOMContentLoaded', () => {
    // Time
    function updateDateTime() {
        const now = new Date();

        // Format Date
        const options = {day: '2-digit', month: 'long', year: 'numeric'};
        document.getElementById('date').textContent = now.toLocaleDateString('en-GB', options);

        // Day Name
        document.getElementById('day').textContent = now.toLocaleDateString('en-GB', {weekday: "long"});

        // Time (HH:MM:SS)
        const time = now.toLocaleTimeString('en-GB', {hour12: true});
        document.getElementById('time').innerHTML = `<span class="fw-semibold"><img src="/static/images/time.gif" alt="Timer Gif" width="25" class="me-1">${time}</span>`
    }

    setInterval(updateDateTime, 1000)
    updateDateTime()

    let attendanceChart = null;

    async function fetchEmployeeDashboard() {
        try {
            const response = await fetch(`/main_employee_dashboard/`);
            const data = await response.json();

            // Last Leave Transaction
            if (data.leave) {
                const leave_type = data.leave.leave_type === 'Full-Day' ? 'Leave' : 'Permission';
                const leave_category = leave_type === 'Leave'
                    ? data.leave.leave_category + ' Leave'
                    : 'Permission';
                let leave_status = '';

                let src = ''
                if (leave_type === 'Permission') {
                    src = '/static/images/permission.gif'
                } else if (leave_type === 'Leave' && data.leave.leave_category === 'Sick') {
                    src = '/static/images/Injections.gif'
                } else {
                    src = '/static/images/casual leave.gif'
                }
    
                if (data.leave.status === 'Approved') {
                    leave_status = 'text-success';
                } else if (data.leave.status === 'Pending') {
                    leave_status = 'text-warning';
                } else {
                    leave_status = 'text-danger';
                }
                const leaveHTML = `
                    <h5 class="fw-bold">Last Leave Status</h5>
                    <p class="text-secondary">${leave_type} Request 
                        <span class="${leave_status} fw-bolder">${data.leave.status}</span>
                    </p>
                    <p class="leave_category fw-semibold mt-4 d-flex align-items-center"><img src="${src}" alt="Injection Gif" width="35" class="me-1">${leave_category} | ${data.leave.date}</p>
                    <div class="right position-absolute top-0 end-0 me-4 text-end">
                        <a href="#" id="view-all-leave" class="d-block arrow fw-bold mt-2 me-2">
                            <span class="link-content">
                                <i class="bi bi-arrow-right fs-4 arrow"></i>
                            </span>
                        </a>
                        <img src="/static/images/calendar.png" alt="Calendar" width="100" class="dashboard-image">
                    </div>
                `;
    
                document.getElementById('second').innerHTML = leaveHTML;
            } else {
                document.getElementById('second').innerHTML = `
                    <h5 class="fw-bolder pb-3">Last Leave Status</h5>
                    <p class="text-secondary">No leave status</p>
                    <div class="right position-absolute top-0 end-0 me-4 text-end">
                        <img src="/static/images/calendar.png" alt="Calendar" width="100" class="dashboard-image">
                    </div>
                `;
            }

            // Link Click event for leave
            const viewAllLink = document.getElementById('view-all-leave');
            const leaveTab = document.getElementById('leave-tab');

            if (viewAllLink && leaveTab) {
                viewAllLink.addEventListener('click', (e) => {
                    e.preventDefault();

                    // Show the Leave tab
                    const tab = new bootstrap.Tab(leaveTab);
                    tab.show();

                    // Scroll to leave section
                    const leaveContent = document.querySelector('#leave-content .leave-records-card');
                    if (leaveContent) {
                        leaveContent.scrollIntoView({ behavior: 'smooth' });
                    }
                });
            }

            // Upcoming holidays
            const holidayDateOptions = {day: '2-digit', month: 'short', year: 'numeric'};
            const holidayDayOptions = {weekday: "long"};

            if (data.holiday) {
                const holidayDateObj = new Date(data.holiday.date);
                const holidayDate = holidayDateObj.toLocaleDateString('en-GB', holidayDateOptions);
                const holidayDay = holidayDateObj.toLocaleDateString('en-GB', holidayDayOptions);
                let holidayReason = "";
                if (!data.holiday.reason === 'reason') {
                    holidayReason = data.holiday.reason;
                } else {
                    holidayReason = data.holiday.title;
                }

                const holidayHTML = `
                    <h5 class="fw-bolder mb-3">Upcoming Holiday</h5>
                    <span class="fw-semibold date">${holidayDate}</span><br>
                    <span class="text-secondary">${holidayDay}</span><br>
                    <span class="reason fw-semibold"><img src="/static/images/Firecracker.gif" alt="Firecracker Gif" width="35" class="me-1">${holidayReason}</span>
                    <div class="right position-absolute top-0 end-0 me-4 text-end">
                        <a href="#" id="holiday-link" class="d-block arrow fw-bold mt-2 me-2">
                            <span class="link-content">
                                <i class="bi bi-arrow-right fs-4 arrow"></i>
                            </span>
                        </a>
                        <img src="/static/images/holiday icon.png" alt="Calendar" width="130" class="mb-3 dashboard-image">
                    </div>
                `;
                document.getElementById('third').innerHTML = holidayHTML;
            } else {
                document.getElementById('third').innerHTML = `
                    <h5 class="fw-bolder pb-3">Upcoming Holiday</h5>
                    <p class="text-secondary">No upcoming holidays</p>
                    <div class="right position-absolute top-0 end-0 me-4 text-end">
                        <img src="/static/images/holiday icon.png" alt="Calendar" width="130" class="mb-3 dashboard-image">
                    </div>
                `;
            }

            const holidayLink = document.getElementById('holiday-link');
            const calendarTab = document.getElementById('calendar-tab');

            if (holidayLink && calendarTab) {
                holidayLink.addEventListener('click', (e) => {
                    e.preventDefault();

                    // Show the Leave tab
                    const tab = new bootstrap.Tab(calendarTab);
                    tab.show();

                    // Scroll to leave section
                    const calendarContent = document.querySelector('#calendar-content');
                    if (calendarContent) {
                        calendarContent.scrollIntoView({ behavior: 'smooth' });
                    }
                });
            }

            // Employee mini profile info
            if (data.employee) {
                const profileHTML = `
                                    <div id="card-header" class="card-header position-relative">
                                        <div class="d-flex align-items-center">
                                            <img src="${data.employee.profile_image}" alt="Employee Profile" class="rounded-4" width="50">
                                            <div class="ms-3">
                                                <span class="text-light fw-bold">${data.employee.nickname}</span><br>
                                                <span id="designation" class="text-secondary">${data.employee.designation}</span>
                                            </div>
                                            <div id="view-profile-icon-to-gif" class="position-absolute top-0 end-0 m-3">
                                                <img src="/static/images/eye icon.png" alt="Eye Icon" width="25">
                                            </div>
                                        </div>
                                    </div>
                                    <div id="card-body" class="card-body">
                                        <p>
                                            <span class="text-secondary">Phone Number</span><br>
                                            <span>${data.employee.phone_number}</span>
                                        </p>
                                        <p>
                                            <span class="text-secondary">Email Address</span><br>
                                            <span>${data.employee.email}</span>
                                        </p>
                                        <p>
                                            <span class="text-secondary">Employee ID</span><br>
                                            <span>${data.employee.employee_id}</span>
                                        </p>
                                        <p>
                                            <span class="text-secondary">Joined On</span><br>
                                            <span>${data.employee.date_of_joining}</span>
                                        </p>
                                        <p>
                                            <span class="text-secondary">Experience</span><br>
                                            <span>${data.employee.experience}</span>
                                        </p>
                                    </div>
                                    `
                document.getElementById('employee-profile-card').innerHTML = profileHTML;
            }

            const imageToGif = document.getElementById('view-profile-icon-to-gif');
            const profileTab = document.getElementById('profile-tab');
            
            if (imageToGif) {
                imageToGif.addEventListener('mouseenter', () => {
                    imageToGif.querySelector('img').src = '/static/images/Eye.gif';
                    imageToGif.querySelector('img').width = 20;
                });
                imageToGif.addEventListener('mouseleave', () => {
                    imageToGif.querySelector('img').src = '/static/images/eye icon.png';
                    imageToGif.querySelector('img').width = 25;
                });
            }

            if (imageToGif && profileTab) {
                imageToGif.addEventListener('click', (e) => {
                    e.preventDefault();

                    // Show profile tab
                    const tab = new bootstrap.Tab(profileTab);
                    tab.show();
                });
            }

            // Employee previous month attendance chart
            createAttendanceChart(data.attendance);

        } catch (e) {
            console.error('Error fetching Employee Dashboard:', e);
        }
    }

    function createAttendanceChart(attendanceData) {
        if (!attendanceData || !attendanceData.labels) {
            console.error('Invalid attendance data');
            return;
        }
        
        const ctx = document.getElementById('attendance-chart');
        if (!ctx) {
            console.error('Chart canvas not found');
            return;
        }
        
        // Destroy existing chart
        if (attendanceChart) {
            attendanceChart.destroy();
        }

        // Check if dark mode is enabled
        const isDarkMode = document.body.classList.contains('dark-mode');
        
        // Define colors based on theme
        const textColor = isDarkMode ? '#ffffff' : '#1e293b';
        const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)';
        const tooltipBg = isDarkMode ? 'rgba(45, 50, 57, 0.95)' : 'rgba(255, 255, 255, 0.95)';
        const tooltipBorder = isDarkMode ? '#3a3f47' : '#e2e8f0';
        const titleColor = isDarkMode ? '#ffffff' : '#1e293b';
        const bodyColor = isDarkMode ? '#b0b3b8' : '#475569';

        // Create gradients
        const workHoursGradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 400);
        workHoursGradient.addColorStop(0, 'rgba(34, 197, 94, 0.8)');
        workHoursGradient.addColorStop(1, 'rgba(34, 197, 94, 0.2)');
        
        const permissionHoursGradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 400);
        permissionHoursGradient.addColorStop(0, 'rgba(59, 130, 246, 0.8)');
        permissionHoursGradient.addColorStop(1, 'rgba(59, 130, 246, 0.2)');

        attendanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: attendanceData.labels,
                datasets: [
                    {
                        label: 'Work Hours',
                        data: attendanceData.work_hours,
                        backgroundColor: workHoursGradient,
                        borderColor: '#16a34a',
                        borderWidth: 2,
                        borderRadius: 6,
                        barPercentage: 0.7,
                        categoryPercentage: 0.8,
                    },
                    {
                        label: 'Permission Hours',
                        data: attendanceData.permission_hours,
                        backgroundColor: permissionHoursGradient,
                        borderColor: '#2563eb',
                        borderWidth: 2,
                        borderRadius: 6,
                        barPercentage: 0.7,
                        categoryPercentage: 0.8,
                    },
                    {
                        label: 'Leave Days',
                        data: attendanceData.leave_days,
                        type: 'line',
                        borderColor: '#ea580c',
                        borderWidth: 3,
                        pointBackgroundColor: isDarkMode ? '#2d3239' : '#ffffff',
                        pointBorderColor: '#ea580c',
                        pointBorderWidth: 3,
                        pointRadius: 6,
                        pointHoverRadius: 10,
                        pointHoverBackgroundColor: '#ea580c',
                        pointHoverBorderColor: isDarkMode ? '#2d3239' : '#ffffff',
                        tension: 0.3,
                        yAxisID: 'y1',
                        order: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Previous Month Attendance Overview',
                        font: {
                            size: 16,
                            weight: 'bold'
                        },
                        color: titleColor,
                        padding: {
                            bottom: 20
                        }
                    },
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 15,
                            font: {
                                size: 12,
                                weight: '600'
                            },
                            color: textColor
                        }
                    },
                    tooltip: {
                        backgroundColor: tooltipBg,
                        titleColor: titleColor,
                        bodyColor: bodyColor,
                        borderColor: tooltipBorder,
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                const datasetLabel = context.dataset.label || '';
                                const value = context.parsed.y;
                                const date = attendanceData.dates[context.dataIndex];

                                if (datasetLabel === 'Leave Days') {
                                    return `${datasetLabel}: ${value === 1 ? 'Yes' : 'No'}`;
                                } else if (datasetLabel === 'Work Hours' || datasetLabel === 'Permission Hours') {
                                    return `${datasetLabel}: ${value} hours`;
                                }
                                return `${datasetLabel}: ${value}`;
                            },
                            afterLabel: function(context) {
                                return `Date: ${attendanceData.dates[context.dataIndex]}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            font: {
                                size: 11,
                                weight: '600'
                            },
                            color: textColor
                        },
                        title: {
                            display: true,
                            text: 'Days of Month',
                            color: textColor,
                            font: {
                                weight: '600'
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            callback: function(value) {
                                return value + 'h';
                            },
                            color: textColor
                        },
                        title: {
                            display: true,
                            text: 'Hours',
                            color: textColor,
                            font: {
                                weight: '600'
                            }
                        }
                    },
                    y1: {
                        position: 'right',
                        beginAtZero: true,
                        max: 1.5,
                        min: -0.5,
                        grid: {
                            drawOnChartArea: false
                        },
                        ticks: {
                            callback: function(value) {
                                if (value === 1) return 'Leave';
                                if (value === 0) return 'Present';
                                return '';
                            },
                            stepSize: 1,
                            color: textColor
                        },
                        title: {
                            display: true,
                            text: 'Leave Status',
                            color: textColor,
                            font: {
                                weight: '600'
                            }
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeOutQuart'
                },
                elements: {
                    line: {
                        fill: false
                    },
                    point: {
                        hoverBackgroundColor: '#ea580c',
                        hoverBorderColor: isDarkMode ? '#2d3239' : '#ffffff'
                    }
                }
            }
        });

        setInterval(() => {
            refreshAttendanceChart();
        }, 1000);
    }

    // Function to refresh the attendance chart
    async function refreshAttendanceChart() {
        try {
            const response = await fetch(`/main_employee_dashboard/`);
            const data = await response.json();
            
            if (data.attendance) {
                // Update the global attendanceData
                attendanceData = data.attendance;
                
                // Check if dark mode status changed
                const currentDarkMode = document.body.classList.contains('dark-mode');
                const previousDarkMode = attendanceChart?.options?.plugins?.title?.color === '#ffffff';
                
                // Only recreate chart if data changed or theme changed
                if (JSON.stringify(data.attendance) !== JSON.stringify(attendanceData) || currentDarkMode !== previousDarkMode) {
                    createAttendanceChart(data.attendance);
                }
            }
        } catch (error) {
            console.error('Error refreshing attendance chart:', error);
        }
    }

    // Initialize the chart refresh system
    function initializeChartAutoRefresh() {
        // Start the refresh cycle
        setInterval(refreshAttendanceChart, 1000);
    }

    initializeChartAutoRefresh()

    fetchEmployeeDashboard();
});