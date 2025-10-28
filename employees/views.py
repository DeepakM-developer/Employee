from django.contrib.auth import authenticate, login, logout
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from employees.models import Employee
from django.utils.timezone import localtime
from datetime import timedelta, time, datetime
from django.http import JsonResponse, HttpResponse
from .forms import *
from django.conf import settings
from django.utils import timezone
from .models import *
import json
import logging
from django.db.models import Q
from django.views.decorators.csrf import csrf_exempt
import pandas as pd
from django.db.models.functions import ExtractYear
from collections import defaultdict
from django.urls import reverse
from django.db import transaction, IntegrityError
from django.core.mail import send_mail
from weasyprint import HTML
import tempfile
from reportlab.pdfgen import canvas
from django.template.loader import render_to_string
from .serializer import *
from django.views.decorators.http import require_http_methods
from django.db.models import Case, When, Value, IntegerField
from django.db.models import Max
from dateutil.relativedelta import relativedelta

# Employee Login
def employee_login(request):
    if request.method == "POST":
        employee_id = request.POST.get("employee_id")
        password = request.POST.get("password")

        try:
            employee = Employee.objects.get(employee_id=employee_id)
            user = authenticate(request, username=employee.username, password=password)

            if user is not None:
                login(request, user)

                return redirect("profile", uuid=employee.uuid)
            else:
                messages.error(request, "Invalid Employee ID or Password")

        except Employee.DoesNotExist:
            messages.error(request, "Invalid Employee ID or Password")

    return render(request, "login.html")

# Calculate_duration between login and logout
def calculate_duration(login_time, logout_time):
    # Handle cases where login or logout is "-"
    if login_time == "-" or logout_time == "-":
        return "-"
    
    if not login_time or not logout_time:
        return "0h 0m 0s"
    
    try:
        today = datetime.now().date()
        login_dt = datetime.combine(today, login_time)
        logout_dt = datetime.combine(today, logout_time)
        
        if logout_dt < login_dt:
            logout_dt += timedelta(days=1)
        
        duration = logout_dt - login_dt
        
        total_seconds = int(duration.total_seconds())
        hours = total_seconds // 3600
        minutes = (total_seconds % 3600) // 60
        seconds = total_seconds % 60
        
        return f"{hours}h {minutes}m {seconds}s"
    
    except Exception as e:
        print(f"Error calculating duration: {e}")
        return "0h 0m 0s"
    
# Calculate duration for morning, afternoon, total duration
def calculate_total_work_duration(morning_duration_str, afternoon_duration_str):
    try:
        # Handle cases where either duration is "-"
        if morning_duration_str == "-" and afternoon_duration_str == "-":
            return "-"
        elif morning_duration_str == "-":
            return afternoon_duration_str
        elif afternoon_duration_str == "-":
            return morning_duration_str
        
        def parse_duration_string(duration_str):
            if not duration_str or duration_str == "0h 0m 0s" or duration_str == "-":
                return 0
            
            import re
            hours_match = re.search(r'(\d+)h', duration_str)
            minutes_match = re.search(r'(\d+)m', duration_str)
            seconds_match = re.search(r'(\d+)s', duration_str)
            
            hours = int(hours_match.group(1)) if hours_match else 0
            minutes = int(minutes_match.group(1)) if minutes_match else 0
            seconds = int(seconds_match.group(1)) if seconds_match else 0
            
            return hours * 3600 + minutes * 60 + seconds
        
        morning_seconds = parse_duration_string(morning_duration_str)
        afternoon_seconds = parse_duration_string(afternoon_duration_str)
        
        total_seconds = morning_seconds + afternoon_seconds
        
        hours = total_seconds // 3600
        minutes = (total_seconds % 3600) // 60
        seconds = total_seconds % 60
        
        return f"{hours}h {minutes}m {seconds}s"
    
    except Exception as e:
        print(f"Error calculating total duration: {e}")
        return "0h 0m 0s"

logger = logging.getLogger(__name__)
@login_required
def profile(request, uuid, dateStr=None):
    employee = get_object_or_404(Employee, uuid=uuid)

    # Complaints
    complaints = Complaint.objects.filter(employee=employee)
    
    # Attendance
    lunch_time = time(13, 35)

    filters = {"employee": employee}
    if dateStr:
        filters["login_date"] = dateStr

    sessions = Attendance.objects.filter(**filters).order_by('login_date', 'login_time')

    def first_in_last_out(sessions):
        if not sessions:
            return None, None
        first = sessions[0].login_time
        last = sessions[-1].logout_time if sessions[-1].logout_time else None
        return first, last

    daily_summary = []
    all_dates = sorted(set([s.login_date for s in sessions]))

    for date in all_dates:
        day_sessions = [s for s in sessions if s.login_date == date]

        # Get leave, permission, holiday data
        leave = LeaveRequest.objects.filter(employee=employee, start_date__lte=date, end_date__gte=date).first()
        permission = LeaveRequest.objects.filter(employee=employee, start_date__lte=date, end_date__gte=date).first()
        holiday_list = GovernmentHoliday.objects.filter(date=date).first()

        # Split sessions based on lunch time boundary
        morning_sessions = [s for s in day_sessions if s.login_time < lunch_time]
        afternoon_sessions = [s for s in day_sessions if s.login_time >= lunch_time]

        # Get first IN and last OUT for morning session (only considering morning times)
        morning_in, morning_out = None, None
        if morning_sessions:
            morning_in = morning_sessions[0].login_time
            
            # For morning OUT, only consider logout times that are before lunch time
            morning_logouts = [s.logout_time for s in morning_sessions if s.logout_time and s.logout_time < lunch_time]
            if morning_logouts:
                morning_out = max(morning_logouts)
            else:
                morning_out = None
        
        # Get first IN and last OUT for afternoon session (only considering afternoon times)
        afternoon_in, afternoon_out = None, None
        if afternoon_sessions:
            afternoon_in = afternoon_sessions[0].login_time
            
            # For afternoon OUT, only consider logout times that are after lunch time
            afternoon_logouts = [s.logout_time for s in afternoon_sessions if s.logout_time and s.logout_time >= lunch_time]
            if afternoon_logouts:
                afternoon_out = max(afternoon_logouts)
            else:
                afternoon_out = None
        
        # Handle edge cases for sessions crossing boundaries
        # If someone logged in morning but logged out in afternoon, don't count it as morning logout
        # If someone logged in afternoon but logged out next day (or very late), handle appropriately
        
        # Convert None to "-" for display
        morning_in = morning_in if morning_in else "-"
        morning_out = morning_out if morning_out else "-"
        afternoon_in = afternoon_in if afternoon_in else "-"
        afternoon_out = afternoon_out if afternoon_out else "-"

        # Calculate durations
        morning_duration = calculate_duration(morning_in, morning_out) if morning_in != "-" and morning_out != "-" else "-"
        afternoon_duration = calculate_duration(afternoon_in, afternoon_out) if afternoon_in != "-" and afternoon_out != "-" else "-"
        
        # Calculate total duration
        total_duration = calculate_total_work_duration(morning_duration, afternoon_duration)

        # Calculate status
        morning_status = "Ontime" if morning_in != "-" and morning_in <= time(9, 35) else "Late" if morning_in != "-" else "-"
        afternoon_status = "Ontime" if afternoon_in != "-" and afternoon_in <= time(14, 20) else "Late" if afternoon_in != "-" else "-"

        # Get latest task
        latest_task = Attendance.objects.filter(employee=employee, login_date=date).values_list('daily_task', flat=True).last()

        daily_summary.append({
            "date": date,
            "morning_in": morning_in,
            "morning_out": morning_out,
            "morning_duration": morning_duration,
            "afternoon_in": afternoon_in,
            "afternoon_out": afternoon_out,
            "afternoon_duration": afternoon_duration,
            "total_duration": total_duration,
            "morning_status": morning_status,
            "afternoon_status": afternoon_status,
            "daily_task": latest_task,
            "leave_category": leave.leave_category if leave else None,
            "permission_start_time": permission.permission_start_time if permission else None,
            "permission_end_time": permission.permission_end_time if permission else None,
            "holiday_list": holiday_list if holiday_list else None,
        })

        # Update attendance records - handle string values properly
        Attendance.objects.filter(employee=employee, login_date=date).update(
            total=total_duration if total_duration != "-" else None, 
            morning_in=morning_in if morning_in != "-" else None, 
            morning_out=morning_out if morning_out != "-" else None, 
            morning_duration=morning_duration if morning_duration != "-" else None, 
            afternoon_in=afternoon_in if afternoon_in != "-" else None, 
            afternoon_out=afternoon_out if afternoon_out != "-" else None,
            afternoon_duration=afternoon_duration if afternoon_duration != "-" else None, 
            morning_status=morning_status if morning_status != "-" else None, 
            afternoon_status=afternoon_status if afternoon_status != "-" else None, 
            leave_category=leave.leave_category if leave else None, 
            permission_start_time=permission.permission_start_time if permission else None, 
            permission_end_time=permission.permission_end_time if permission else None
        )

    # Daily Task
    daily_task = request.POST.get("daily_task")
    if daily_task:
        Attendance.objects.filter(employee=employee, login_date=date).update(daily_task = daily_task)
        messages.success(request, "Task updated successfully!")
        return redirect("profile", uuid=employee.uuid)

    # Leave
    leave_form = LeaveRequestForm(employee=employee)
    leave_records = LeaveRequest.objects.filter(employee=employee).order_by('-applied_on')
    all_leaves = LeaveRequest.objects.filter(status='Approved').values(
        'employee__username', 'start_date', 'end_date', 'leave_type',
        'permission_start_time', 'permission_end_time', 'reason', 'leave_category'
    )

    # Notifications & Government Holidays
    notifications = Notification.objects.order_by('-created_at')[:5]
    government_holidays = GovernmentHoliday.objects.all()

    # Likes
    if 'like_submit' in request.POST:
        post_id = request.POST.get('post_id')
        try:
            post = get_object_or_404(GeneralPost, id=post_id)
            like, created = GeneralPostLike.objects.get_or_create(post=post, employee=request.user)
            if not created:
                like.delete()
            return JsonResponse({'likes_count': post.likes.count()})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    if request.method == 'POST':
        # Leave Request
        leave_form = LeaveRequestForm(request.POST, employee=employee)
        if leave_form.is_valid():
            leave_request = leave_form.save(commit=False)
            leave_request.employee = employee
            leave_request.leave_category = leave_form.cleaned_data.get('leave_category')
            leave_request.save()

            if leave_request.leave_type == "Full-Day" and not leave_request.end_date:
                messages.error(request, "End date is required for Full-Day Leave.")
                return redirect("profile", uuid=employee.uuid)

            if leave_request.leave_type == "Short-Permission" and (
                not leave_request.permission_start_time or not leave_request.permission_end_time
            ):
                messages.error(request, "Start and End Time are required for Short Permission.")
                return redirect("profile", uuid=employee.uuid)
            
            # Update attendance for leave dates
            start_date = leave_request.start_date
            end_date = leave_request.end_date or start_date
            for date in (start_date + timedelta(days=n) for n in range((end_date - start_date).days + 1)):
                Attendance.objects.filter(
                    employee=employee,
                    login_date__range=(leave_request.start_date, leave_request.end_date or leave_request.start_date)
                ).update(
                    leave_category=leave_request.leave_category
                )

                Attendance.objects.filter(
                    employee=employee,
                    login_date=date
                ).update(
                    permission_start_time=leave_request.permission_start_time,
                    permission_end_time=leave_request.permission_end_time
                )

            messages.success(request, "Leave/Permission applied successfully!")
            return redirect("profile", uuid=employee.uuid)

    # AJAX Refresh Leave Data
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        employee.refresh_from_db()
        leave_data = list(leave_records.values(
            'id', 'leave_type', 'start_date', 'end_date',
            'permission_start_time', 'permission_end_time', 'reason', 'status', 'leave_category'
        ))

        date_obj = datetime.strptime(dateStr, "%Y-%m-%d").date()

        attendance_qs = Attendance.objects.filter(employee=employee, login_date=date_obj).order_by('login_time')
        attendance = attendance_qs.last()

        return JsonResponse({
            'attendance_morning_in': f"{attendance.morning_in.strftime('%I:%M %p')}" if attendance and attendance.morning_in else '-',
            'attendance_morning_out': f"{attendance.morning_out.strftime('%I:%M %p')}" if attendance and attendance.morning_out else '-',
            'attendance_morning_duration': attendance.morning_duration if attendance else '-',
            'attendance_afternoon_in': f"{attendance.afternoon_in.strftime('%I:%M %p')}" if attendance and attendance.afternoon_in else '-',
            'attendance_afternoon_out': f"{attendance.afternoon_out.strftime('%I:%M %p')}" if attendance and attendance.afternoon_out else '-',
            'attendance_afternoon_duration': attendance.afternoon_duration if attendance else '-',
            'attendance_daily_task': attendance.daily_task if attendance else '-',
            'attendance_total_durations': attendance.total if attendance else '-',
            'leave_records': leave_data,
            'casual_leave_balance': employee.casual_leave_balance,
            'sick_leave_balance': employee.sick_leave_balance,
            'all_leaves': list(all_leaves),
        }, safe=False)

    context = {
        'employee': employee,
        'complaints': complaints,
        "attendance": Attendance.objects.filter(employee=employee),
        "daily_summary": daily_summary,
        'leave_form': leave_form,
        'leave_records': leave_records,
        'casual_leave_balance': employee.casual_leave_balance,
        'sick_leave_balance': employee.sick_leave_balance,
        'all_leaves': list(all_leaves),
        'notifications': notifications,
        'government_holidays': government_holidays,
    }

    return render(request, 'profile_backup.html', context)

@login_required
def profile_view(request, uuid):
    visited_employee = get_object_or_404(Employee, uuid=uuid)
    
    # Only proceed if visiting someone else's profile
    if request.user != visited_employee.user:
        # Check if a visit already exists in the last 30 minutes
        recent_visit_exists = ProfileVisit.objects.filter(
            visitor=request.user,
            visited=visited_employee.user,
            timestamp__gte=timezone.now() - timedelta(minutes=30)
        ).exists()
        
        if not recent_visit_exists:
            # Create the visit record
            ProfileVisit.objects.create(
                visitor=request.user,
                visited=visited_employee.user
            )
            
            # Store the message in the visited user's session
            from django.contrib.messages import get_messages
            storage = get_messages(request)
            storage.visited_user = visited_employee.user  # Associate with visited user
            
            # Add the message (will appear when visited_user loads a page)
            messages.add_message(
                request,  # The current request (visitor)
                messages.INFO,
                f"{request.user.username} visited your profile"
            )

    return render(request, "view_profile.html", {"employee": visited_employee})

# Employee Logout
def employee_logout(request):
    if request.user.is_authenticated:
        logout(request)
    return redirect('login')

def employee_search(request):
    query = request.GET.get('q', '')
    if query:
        # Filter employees by username and exclude deactivated employees
        employees = Employee.objects.filter(username__icontains=query, is_active=True)
        data = [
            {
                "uuid": str(emp.uuid), 
                "username": emp.username, 
                "profile_picture": emp.profile_picture.url
            }
            for emp in employees
        ]
        return JsonResponse(data, safe=False)
    return JsonResponse([], safe=False)

@login_required
def view_employee_profile(request, uuid):
    employee = get_object_or_404(Employee, uuid=uuid) 
    if request.user != employee:
        ProfileVisit.objects.create(visitor=request.user, visited=employee)
    return render(request, 'view_profile.html', {"employee": employee})

@login_required
def profile_view(request, username):
    visited_user = get_object_or_404(User, username=username)
    if request.user != visited_user:
        ProfileVisit.objects.create(visitor=request.user, visited=visited_user)
    return render(request, "profile.html", {"visited_user": visited_user})

@login_required
def search_employee(request):
    query = request.GET.get("q", "")
    employees = Employee.objects.filter(username__icontains=query).exclude(id=request.user.id)
    data = [
        {
            "id": emp.id,
            "username": emp.username,
            "profile_picture": emp.profile_picture.url if emp.profile_picture else "/static/default-profile.png"
        }
        for emp in employees
    ]
    return JsonResponse(data, safe=False)

def admin_login(request):
    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")

        user = authenticate(request, username=username, password=password)

        if user is not None and user.is_superuser:
            login(request, user)
            current_time = localtime()
            current_time_time = current_time.time()

            # ✅ DO NOT close sessions here

            # Determine current session
            if time(6, 0) <= current_time_time < time(13, 30):
                session = "morning"
                late_time = time(9, 35)
            else:
                session = "afternoon"
                late_time = time(14, 20)

            status = "On Time" if current_time_time <= late_time else "Late"

            AdminAttendance.objects.create(
                admin=user,
                session=session,
                status=status,
                login_time=current_time
            )

            return redirect('admin_dashboard')

        messages.error(request, "Invalid Admin Credentials")
    return render(request, "admin_login.html")

def admin_logout(request):
    if request.user.is_authenticated and request.user.is_superuser:
        current_time = localtime()

        # Close any open sessions
        updated = AdminAttendance.objects.filter(
            admin=request.user,
            logout_time__isnull=True
        )

        if updated.exists():
            for session in updated:
                session.logout_time = current_time
                session.save()
            messages.success(request, "Successfully logged out")
        else:
            messages.warning(request, "No active session found")

        logout(request)
    return redirect('admin_login')

@login_required
def admin_dashboard(request):
    if not request.user.is_staff:
        return redirect('admin_login')

    employees = Employee.objects.all()
    leave_requests = LeaveRequest.objects.filter(status='Pending')
    leave_records = LeaveRequest.objects.exclude(status='Pending')
    complaints = Complaint.objects.all().order_by('-created_at')
    government_holidays = GovernmentHoliday.objects.all()

    # Fetch admin login records
    admin_attendance = AdminAttendance.objects.all().order_by('-login_time')
    attendance_records = AdminAttendance.objects.filter(admin=request.user).order_by('-login_time')
    
    # Calculate daily totals
    daily_totals = defaultdict(timedelta)
    for record in attendance_records:
        if record.logout_time:
            date = localtime(record.login_time).date()
            duration = localtime(record.logout_time) - localtime(record.login_time)
            daily_totals[date] += duration
    
    # Convert to readable format
    formatted_totals = []
    for date, total in sorted(daily_totals.items(), reverse=True):
        total_seconds = total.total_seconds()
        hours = int(total_seconds // 3600)
        minutes = int((total_seconds % 3600) // 60)
        formatted_totals.append({
            'date': date,
            'total': f"{hours}:{minutes:02d} Hours"
        })
    


    context = {
        'employees': employees,
        'leave_requests': leave_requests,
        'leave_records': leave_records,
        'complaints': complaints,
        'government_holidays': government_holidays,
        'form': HolidayUploadForm(),
        'admin_attendance': attendance_records,
        'daily_totals': formatted_totals,
    }
    return render(request, 'admin/dashboard.html', context)

@login_required
def leave_requests(request):
    if not request.user.is_staff:
        return redirect('admin_login')

    leave_requests = LeaveRequest.objects.all()

    # Count pending leave requset
    pending_count = LeaveRequest.objects.filter(status='pending').count()
    return render(request, 'admin/dashboard.html', {'leave_requests': leave_requests, 'pending_leave_count': pending_count})

@login_required
def approve_leave_request(request, leave_id):
    leave = get_object_or_404(LeaveRequest, id=leave_id)
    if leave.status != 'Approved':
        if leave.leave_type == 'Full-Day':
            employee = leave.employee
            num_days = (leave.end_date - leave.start_date).days + 1

            if leave.leave_category == 'Casual' and employee.casual_leave_balance >= num_days:
                employee.casual_leave_balance -= num_days
            elif leave.leave_category == 'Sick' and employee.sick_leave_balance >= num_days:
                employee.sick_leave_balance -= num_days

            employee.save()

        leave.status = 'Approved'
        leave.save()

        # Get updated count
        pending_count = LeaveRequest.objects.filter(status='Pending').count()

        return JsonResponse({
            "success": True, 
            "message": "Leave approved successfully!",
            "status": "Approved",
            "status_color": "success",
            "pending_count": pending_count
        })
    return JsonResponse({
        "success": False, 
        "message": "Leave already approved."
    })

@login_required
def reject_leave_request(request, leave_id):
    leave = get_object_or_404(LeaveRequest, id=leave_id)
    if leave.status != 'Rejected':
        leave.status = 'Rejected'
        leave.save()
        
        # Get updated count
        pending_count = LeaveRequest.objects.filter(status='Pending').count()
        
        return JsonResponse({
            "success": True, 
            "message": "Leave rejected successfully!",
            "status": "Rejected",
            "status_color": "danger",
            "pending_count": pending_count
        })
    return JsonResponse({
        "success": False, 
        "message": "Leave already rejected."
    })

logger = logging.getLogger(__name__)

@login_required
def edit_employee(request, uuid):
    employee = get_object_or_404(Employee, uuid=uuid)
    
    if request.method == 'POST':
        form = EmployeeForm(request.POST, request.FILES, instance=employee)
        if form.is_valid():
            employee = form.save()
            
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': True,
                    'message': 'Employee updated successfully!',
                    'redirect_url': reverse('admin_dashboard')
                })
            messages.success(request, 'Employee updated successfully!')
            return JsonResponse({'success': True, 'redirect_url': reverse('admin_dashboard')})
        else:
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': False,
                    'errors': form.errors.get_json_data()
                }, status=400)
    
    else:
        form = EmployeeForm(instance=employee)
    
    return render(request, 'admin/edit_employee.html', {
        'form': form,
        'employee': employee
    })

def delete_employee(request, uuid):
    employee = get_object_or_404(Employee, uuid=uuid)
    employee_name = employee.username

    # Mark the employee as inactive instead of deleting
    employee.is_active = False
    employee.save()

    # Set session flag for employee deactivated
    request.session['employee_deactivated'] = employee_name
    messages.success(request, f"Employee {employee_name} has been deactivated.")

    return redirect('admin_dashboard')

def activate_employee(request, uuid):
    employee = get_object_or_404(Employee, uuid=uuid)
    employee_name = employee.username

    # Mark the employee as active
    employee.is_active = True
    employee.save()

    # Set session flag for employee activated
    request.session['employee_activated'] = employee_name
    messages.success(request, f"Employee {employee_name} has been activated.")

    return redirect('admin_dashboard')

def search_employees(request):
    if 'term' in request.GET:
        qs = Employee.objects.filter(username__icontains=request.GET.get('term'))
        results = [{'id': emp.id, 'username': emp.username} for emp in qs]
        return JsonResponse(results, safe=False)

# Get Employee Details
def get_employee_details(request, uuid):
    try:
        employee = Employee.objects.get(uuid=uuid)

        # Get the latest record ID for each date
        latest_ids = (
            Attendance.objects
            .filter(employee=employee)
            .values('login_date')
            .annotate(latest_id=Max('id'))
            .values_list('latest_id', flat=True)
        )

        # Now fetch only those latest records
        latest_records = Attendance.objects.filter(id__in=latest_ids)

        records_with_duration = []
        for record in latest_records:
            government_holiday = GovernmentHoliday.objects.filter(date = record.login_date).values('title', 'reason')
            government_holiday_list = list(government_holiday)
            records_with_duration.append({
                'date': record.login_date if record.login_date else 'N/A',
                'morning_login_time': record.morning_in.strftime('%H:%M:%S') if record.morning_in else 'N/A',
                'morning_logout_time': record.morning_out.strftime('%H:%M:%S') if record.morning_out else 'N/A',
                'afternoon_login_time': record.afternoon_in.strftime('%H:%M:%S') if record.afternoon_in else 'N/A',
                'afternoon_logout_time': record.afternoon_out.strftime('%H:%M:%S') if record.afternoon_out else 'N/A',
                'total_duration': record.total if record.total else 'N/A',
                'leave_category': record.leave_category if record.leave_category else None,
                'permission_start_time': record.permission_start_time if record.permission_start_time else 'N/A',
                'permission_end_time': record.permission_end_time if record.permission_end_time else 'N/A',
                'government_holiday': government_holiday_list if government_holiday_list else None
            })

        data = {
            'name': employee.username or 'N/A',
            'email': employee.email or 'N/A',
            'role': employee.designation or 'N/A',
            'profile_pic': employee.profile_picture.url if employee.profile_picture else '/static/default-profile.png',
            'date_of_joining': employee.date_of_joining.strftime('%Y-%m-%d') if employee.date_of_joining else 'N/A',
            'phone': employee.phone or 'N/A',
            'emergency_contact': employee.emergency_contact or 'N/A',
            'pan_no': employee.pan_no or 'N/A',
            'aadhaar_no': employee.aadhaar_no or 'N/A',
            'bank_account_no': employee.bank_account_no or 'N/A',
            'casual_leave_balance': employee.casual_leave_balance or 0,
            'sick_leave_balance': employee.sick_leave_balance or 0,
            'experience': employee.calculate_experience() if hasattr(employee, 'calculate_experience') else 'N/A',
            'attendance': records_with_duration,
            'pan_document': employee.pan_document.url if employee.pan_document else None,
            'aadhaar_document': employee.aadhaar_document.url if employee.aadhaar_document else None,
            'additional_document': employee.additional_document.url if employee.additional_document else None,
        }

        return JsonResponse(data)
    except Employee.DoesNotExist:
        return JsonResponse({'error': 'Employee not found'}, status=404)
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        import traceback
        traceback.print_exc()
        return JsonResponse({'error': f'Internal server error: {str(e)}'}, status=500)
    
@login_required
def raise_complaint(request):
    if request.method == 'POST':
        form = ComplaintForm(request.POST, request.FILES)
        if form.is_valid():
            complaint = form.save(commit=False)
            if not form.cleaned_data['anonymous']:
                complaint.employee = request.user
            complaint.save()

            # Send email to admin
            send_mail(
                subject=f"New Complaint: {complaint.get_category_display()}",
                message=f"""
                            New Complaint Raised:
                            Category: {complaint.get_category_display()}
                            Priority: {complaint.get_priority_display()}
                            Description: {complaint.description}

                            View it in the admin panel.
                        """,
                from_email='jeyarampg@gmail.com',
                recipient_list=['admin@example.com'],
                fail_silently=True
            )

            messages.success(request, "Complaint submitted successfully!")
            return redirect('profile', uuid=request.user.uuid)  # Redirect to the profile page with the user's UUID
        else:
            messages.error(request, "There was an error with your submission. Please check the form.")
    else:
        form = ComplaintForm()

    complaints = Complaint.objects.filter(employee=request.user) if request.user.is_authenticated else []
    return render(request, 'complaint.html', {'form': form, 'complaints': complaints})

@login_required
def update_complaint_status(request, complaint_id):
    if request.method == 'POST':
        complaint = get_object_or_404(Complaint, id=complaint_id)
        new_status = request.POST.get('status')
        if new_status in ['Pending', 'In Progress', 'Resolved']:
            complaint.status = new_status
            complaint.save()
            # Return new status and color
            return JsonResponse({
                'success': True,
                'message': f"Complaint status updated to {new_status}.",
                'status': complaint.get_status_display(),
                'status_color': get_status_color(complaint.status)
            })
        else:
            return JsonResponse({'success': False, 'message': "Invalid status."})

@login_required
def get_complaints(request):
    complaints = Complaint.objects.filter(status='Pending').order_by('-created_at')
    data = [
        {
            'id': complaint.id,
            'employee': 'Anonymous' if complaint.anonymous else complaint.employee.username,
            'category': complaint.get_category_display(),
            'priority': complaint.get_priority_display(),
            'status': complaint.get_status_display(),
            'description': complaint.description or 'No description provided.',
            'file': complaint.file.url if complaint.file else None,
            'created_at': complaint.created_at.strftime('%d %b %Y, %H:%M'),
            'priority_color': get_priority_color(complaint.priority),
            'status_color': get_status_color(complaint.status)
        }
        for complaint in complaints
    ]
    return JsonResponse({'complaints': data, 'count': complaints.count()})

def get_priority_color(priority):
    if priority == 'Low':
        return 'success'
    elif priority == 'Medium':
        return 'info'
    elif priority == 'High':
        return 'warning'
    else:
        return 'danger'

def get_status_color(status):
    if status == 'Pending':
        return 'warning'
    elif status == 'In Progress':
        return 'info'
    else:
        return 'success'

@login_required
def generate_payslip(request, uuid):
    employee = get_object_or_404(Employee, uuid=uuid)
    logo_path = request.build_absolute_uri(settings.STATIC_URL + 'images/companylogo.png')

    if request.user != employee:
        messages.error(request, "You can only generate your own payslip.")
        return redirect("profile", uuid=request.user.uuid)

    if request.method == 'POST':
        month = int(request.POST.get('month'))
        year = int(request.POST.get('year'))

        # Ensure the employee cannot generate payslips before their joining date
        if employee.date_of_joining:
            joining_month = employee.date_of_joining.month
            joining_year = employee.date_of_joining.year

            if (year < joining_year) or (year == joining_year and month < joining_month):
                messages.error(request, "You cannot generate a payslip for a period before your joining date.")
                return redirect("profile", uuid=request.user.uuid)

        # **Calculate Pay Date (6th of next month)**
        pay_date = datetime(year, month, 6).strftime('%Y-%m-%d')

        # Calculate total days in the month
        total_days_in_month = (datetime(year, month + 1, 1) - timedelta(days=1)).day if month != 12 else 31

        # Get holidays in the month
        holidays = GovernmentHoliday.objects.filter(date__year=year, date__month=month)
        holiday_dates = [holiday.date for holiday in holidays]

        # Get employee leave balance
        casual_leave_balance = employee.casual_leave_balance
        sick_leave_balance = employee.sick_leave_balance
        total_leave_balance = casual_leave_balance + sick_leave_balance

        # Get approved leaves taken in the month
        leaves = LeaveRequest.objects.filter(
            employee=employee,
            start_date__lte=datetime(year, month, total_days_in_month),
            end_date__gte=datetime(year, month, 1),
            status='Approved'
        )

        leave_dates = []
        for leave in leaves:
            current_date = leave.start_date
            while current_date <= leave.end_date:
                if current_date.month == month and current_date.year == year:
                    leave_dates.append(current_date)
                current_date += timedelta(days=1)

        # **Calculate Paid Working Days**
        paid_days = total_days_in_month - len(holiday_dates)

        # **Calculate LOP Days Properly**
        leave_days_taken = len(leave_dates)  # Total leaves taken in the month
        lop_days = max(0, leave_days_taken - total_leave_balance)  # Only count LOP when leave balance is exhausted

        # **Calculate salary deductions for LOP**
        daily_salary = employee.employee_salary / paid_days
        lop_deduction = lop_days * daily_salary

        # **Calculate Net Payable Salary**
        net_salary = employee.employee_salary - lop_deduction
        
        
        pay_date = datetime(year, month, 6) + timedelta(days=32)  # Move to next month first
        pay_date = pay_date.replace(day=6) 

        # **Prepare context for payslip template**
        context = {
            'employee': {
                'employee_name': employee.username,
                'employee_id': employee.employee_id,
                'dob': employee.date_of_birth,
                'doj': employee.date_of_joining,
                'account_no': employee.bank_account_no,
                'ifsc_code': employee.bank_ifsc,
                'logo_path': logo_path,
            },
            'payslip': {
                'pay_period': f"{month}/{year}",
                'paid_days': paid_days,
                'loss_of_pay_days': lop_days,
                'pay_date': pay_date.strftime('%Y-%m-%d'),
                'incentive': 0,
                'unpaid_leaves': lop_days,
                'hra': 0,
                'total_deductions': round(lop_deduction, 2),
                'total_earnings': employee.employee_salary,
                'net_payable': round(net_salary, 2),
            },
            'company_name': 'Nextwebby MindPower LLP',
            'company_address': '21, Balaji Nagar, Kalainagar Extension',
            'company_address2': "Madurai-625017",
            'company_phone': '7810025319',
            'company_email': 'nextwebbymindpower@gmail.com',
            'company_website': 'www.nextwebbymindpower.com',
        }

        # **Render the HTML template**
        html_string = render_to_string('payslip_template.html', context)

        # **Generate PDF using WeasyPrint**
        html = HTML(string=html_string)
        pdf_file = tempfile.NamedTemporaryFile(delete=False, suffix='.pdf')
        html.write_pdf(pdf_file.name)

        # **Serve the PDF as a downloadable response**
        with open(pdf_file.name, 'rb') as pdf:
            response = HttpResponse(pdf.read(), content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="payslip_{employee.username}_{month}_{year}.pdf"'
            return response

    return render(request, 'profile.html')

def generate_pdf(request, employee, month, year, paid_days, salary):
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="payslip_{employee.employee_id}_{month}_{year}.pdf"'

    p = canvas.Canvas(response)
    p.drawString(100, 750, f"Payslip for {employee.username}")
    p.drawString(100, 730, f"Employee ID: {employee.employee_id}")
    p.drawString(100, 710, f"Month: {month}/{year}")
    p.drawString(100, 690, f"Paid Days: {paid_days}")
    p.drawString(100, 670, f"Salary: {salary:.2f}")
    p.showPage()
    p.save()

    return response

def custom_csrf_failure_view(request, reason=""):
    return render(request, "403.html", {"reason": reason}, status=403)

def fetch_notifications(request):
    if request.user.is_authenticated:
        unread_count = request.user.notifications.filter(is_read=False).count()
        notifications = request.user.notifications.filter(is_read=False).select_related('post', 'post__employee')[:5]
        
        notifications_data = [{
            'id': n.id,
            'post_id': n.post.id,
            'username': n.post.employee.username,
            'profile_pic': n.post.employee.profile_picture.url if n.post.employee.profile_picture else '',
            'text': n.post.text[:50] + ('...' if len(n.post.text) > 50 else ''),
            'created_at': n.created_at.strftime("%b %d, %Y %H:%M")
        } for n in notifications]
        
        return JsonResponse({
            'new_posts': unread_count,
            'notifications': notifications_data
        })
    return JsonResponse({'new_posts': 0, 'notifications': []})

def mark_notification_read(request, notification_id):
    if request.user.is_authenticated:
        notification = get_object_or_404(Notification, id=notification_id, user=request.user)
        notification.is_read = True
        notification.save()
        return JsonResponse({'success': True})
    return JsonResponse({'success': False}) 

def check_employee_id(request):
    employee_id = request.GET.get('employee_id')
    current_uuid = request.GET.get('current_uuid')  # Add this parameter
    
    queryset = Employee.objects.filter(employee_id=employee_id)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_pan(request):
    pan_no = request.GET.get('pan_no', '')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(pan_no=pan_no)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_aadhaar(request):
    aadhaar_no = request.GET.get('aadhaar_no')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(aadhaar_no=aadhaar_no)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_email(request):
    email = request.GET.get('email')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(email=email)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_personal_email(request):
    personal_email = request.GET.get('personal_email')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(personal_email=personal_email)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_driving_license(request):
    driving_license = request.GET.get('driving_license', '')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(driving_license=driving_license)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_bank_account(request):
    bank_account_no = request.GET.get('bank_account_no', '')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(bank_account_no=bank_account_no)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

# Admin Employee Filter
def filter_employee(request):
    employees = Employee.objects.all()

    name = request.GET.get('filtername')
    role = request.GET.get('filterrole')

    if name:
        employees = employees.filter(username__icontains=name)

    if role:
        employees = employees.filter(grade=role)

    # Display the employee list in this order: HR -> NW -> T -> I 
    employees = employees.annotate(
        employee_order=Case(
            When(employee_id__startswith='HR', then=Value(1)),
            When(employee_id__startswith='NW', then=Value(2)),
            When(employee_id__startswith='T', then=Value(3)),
            When(employee_id__startswith='I', then=Value(4)),
            default=Value(5),
            output_field=IntegerField(),
        )
    ).order_by("employee_order", "employee_id")

    data = []
    for emp in employees:
        # if emp.is_superuser:
        #     continue

        data.append({
            "id": emp.employee_id,
            "name": emp.username,
            "nickname": emp.nickname,
            "role": emp.designation,
            "profile_photo": emp.profile_picture.url if emp.profile_picture else "",
            "uuid": str(emp.uuid),
            "email": emp.email,
            "is_active": emp.is_active,
        })

    return JsonResponse({"employees": data})

# Upload Holiday List
def upload_holiday(request):
    show_modal = False # to show errors in the modal

    if request.method == 'POST':
        form = HolidayUploadForm(request.POST, request.FILES)
        show_modal = True

        if form.is_valid():
            excel_file = form.cleaned_data['file']
            filename = excel_file.name.lower()

            try:
                if filename.endswith('.xlsx'):
                    df = pd.read_excel(excel_file, engine='openpyxl')
                elif filename.endswith('.xls'):
                    df = pd.read_excel(excel_file, engine='xlrd')
                elif filename.endswith('.csv'):
                    df = pd.read_csv(excel_file)
                else:
                    form.add_error('file', "Invalid file format. Please upload .xls, .xlsx, or .csv only.")

                if not form.errors:
                    for index, row in df.iterrows():
                        date_value = row.get('Date') or row.get('date')

                        if date_value:
                            date_obj = pd.to_datetime(date_value)
                            date = date_obj.strftime('%Y-%m-%d')

                        GovernmentHoliday.objects.update_or_create(
                            title=row.get('Title') or row.get('title'),
                            date=date,
                            reason=row.get('Reason') or row.get('reason', '')
                        )
                    return redirect('admin_dashboard')

            except Exception as e:
                form.add_error('file', f"Error reading file: {str(e)}")

    else:
        form = HolidayUploadForm()

    return render(request, 'admin/calendar.html', {'form': form, 'show_modal': show_modal})

# Response for Holiday List
def get_uploaded_holiday(request):
    year = request.GET.get('year')

    if not year:
        year = datetime.date.today().year

    holidays = GovernmentHoliday.objects.annotate(holiday_year = ExtractYear('date')).filter(holiday_year = year)

    events = []
    for holiday in holidays:
        events.append({
            'title':holiday.title,
            'date': holiday.date.strftime('%Y-%m-%d'),
            'reason': holiday.reason
        })

    return JsonResponse(events, safe=False)

# Create Group
@require_http_methods(["POST"])
def create_group(request):
    current_employee = request.user
    
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        # AJAX request
        group_name = request.POST.get("name")
        member_ids = request.POST.getlist("members")
        
        errors = {}
        
        # Validate group name
        if not group_name or not group_name.strip():
            errors['name'] = ['Group name is required.']
        elif len(group_name.strip()) < 3:
            errors['name'] = ['Group name must be at least 3 characters long.']
        
        if errors:
            return JsonResponse({
                'success': False,
                'message': 'Please correct the errors below.',
                'errors': errors
            }, status=400)
        
        try:
            # Check if group name already exists
            if GroupChat.objects.filter(name=group_name.strip()).exists():
                return JsonResponse({
                    'success': False,
                    'message': 'A group with this name already exists. Please choose a different name.'
                }, status=400)
            
            # Create group
            group = GroupChat.objects.create(
                name=group_name.strip(),
                created_by=current_employee
            )
            
            # Add members if any selected
            if member_ids:
                # Add current user as a member automatically
                member_ids.append(str(current_employee.id))
                members = Employee.objects.filter(id__in=member_ids)
                group.members.add(*members)
            else:
                # Add only current user if no members selected
                group.members.add(current_employee)
            
            return JsonResponse({
                'success': True,
                'message': f'Group "{group.name}" created successfully!',
                'group_id': group.id,
                'group_name': group.name
            })
            
        except Exception as e:
            print(f"Error creating group: {str(e)}")
            return JsonResponse({
                'success': False,
                'message': 'An error occurred while creating the group. Please try again.'
            }, status=500)
    
    else:
        # Non-AJAX request (fallback)
        group_name = request.POST.get("name")
        member_ids = request.POST.getlist("members")
        
        if group_name:
            group = GroupChat.objects.create(
                name=group_name,
                created_by=current_employee
            )
            
            if member_ids:
                group.members.add(*Employee.objects.filter(id__in=member_ids))
            # For non-AJAX, you might want to redirect or show a message
            employees = Employee.objects.exclude(id=current_employee.id)
            return render(request, "create_group.html", {
                "employees": employees,
                "success_message": f'Group "{group.name}" created successfully!'
            })
        
        employees = Employee.objects.exclude(id=current_employee.id)
        return render(request, "create_group.html", {"employees": employees})

# Group Chat Home
def group_chat_home(request):
    current_employee = Employee.objects.get(username=request.user.username)

    # Serialize groups with unread counts
    groups = GroupChat.objects.filter(members=current_employee)

    groups_data = []
    for group in groups:
        # Count unread messages for this user in this group
        unread_count = GroupMessage.objects.filter(
            group=group
        ).exclude(
            groupmessagereadstatus__user=current_employee
        ).count()

        groups_data.append({
            'id': group.id,
            'name': group.name,
            'members': group.members.count(),
            'unread_count': unread_count
        })

    return JsonResponse({
        'groups': groups_data,
    })

def group_chat_messages(request, group_id=None):
    current_employee = Employee.objects.get(username=request.user.username)

    group_data = None
    messages_data = []

    if group_id:
        group = get_object_or_404(GroupChat, id=group_id, members=current_employee)

        if request.method == "POST":
            content = request.POST.get('message')
            if content:
                GroupMessage.objects.create(
                    group=group,
                    sender=current_employee,
                    text=content
                )
                return redirect("group_chat_with", group_id=group_id)

        messages = group.messages.select_related("sender").order_by("timestamp")

        # Mark messages as read when user views them, EXCLUDING messages they sent
        unread_messages = messages.exclude(
            sender=current_employee  # EXCLUDE MESSAGES SENT BY CURRENT USER
        ).exclude(
            groupmessagereadstatus__user=current_employee
        )
        
        for msg in unread_messages:
            GroupMessageReadStatus.objects.get_or_create(user=current_employee, message=msg)

        # Serialize messages
        for msg in messages:
            profile_url = None
            if msg.sender.profile_picture:
                profile_url = request.build_absolute_uri(msg.sender.profile_picture.url)
            
            messages_data.append({
                'id': msg.id,
                'sender': msg.sender.nickname if msg.sender.nickname else msg.sender.username,
                'sender_id': msg.sender.id,
                'content': msg.text,
                'profile': profile_url,
                'timestamp': msg.timestamp
            })

        group_data = {
            'id': group.id,
            'name': group.name,
        }

    return JsonResponse({
        'group': group_data,
        'group_messages': messages_data,
        'current_employee': {
            'id': current_employee.id
        }
    })

# group unread counts
@login_required
def group_unread_counts(request):
    current_employee = Employee.objects.get(username=request.user.username)
    groups = GroupChat.objects.filter(members=current_employee)
    
    unread_data = {}
    for group in groups:
        unread_count = GroupMessage.objects.filter(
            group=group
        ).exclude(
            sender=current_employee
        ).exclude(
            groupmessagereadstatus__user=current_employee
        ).count()
        unread_data[str(group.id)] = unread_count
    
    return JsonResponse(unread_data)

@login_required
def mark_group_messages_read(request, group_id):
    current_employee = Employee.objects.get(username=request.user.username)
    group = get_object_or_404(GroupChat, id=group_id, members=current_employee)
    
    unread_messages = GroupMessage.objects.filter(
        group=group
    ).exclude(
        sender=current_employee
    ).exclude(
        groupmessagereadstatus__user=current_employee
    )
    
    for msg in unread_messages:
        GroupMessageReadStatus.objects.get_or_create(user=current_employee, message=msg)
    
    return JsonResponse({'status': 'success', 'message': 'Messages marked as read'})

@login_required
def chat_home(request, employee_uuid=None):
    current_employee = get_object_or_404(Employee, username=request.user.username)

    if request.user.is_superuser:
        employees = Employee.objects.exclude(uuid=current_employee.uuid)
    else:
        employees = Employee.objects.exclude(uuid=current_employee.uuid)
        superusers = Employee.objects.filter(is_superuser=True)
        employees = employees | superusers

    search = request.GET.get('search')
    if search:
        employees = employees.filter(
            Q(username__icontains=search) |
            Q(nickname__icontains=search) |
            Q(employee_id__icontains=search)
        )

    chat_with = None
    messages = []

    if employee_uuid:
        chat_with = get_object_or_404(Employee, uuid=employee_uuid)

    employees_data = []
    for emp in employees:
        all_messages = Message.objects.filter(
            Q(sender=current_employee, receiver=emp) |
            Q(sender=emp, receiver=current_employee)
        )
        
        last_message = all_messages.order_by('-timestamp').first()
        
        unread_count = Message.objects.filter(
            sender=emp,
            receiver=current_employee,
            is_read=False
        ).count()

        employees_data.append({
            "uuid": str(emp.uuid),
            "username": emp.nickname if emp.nickname else emp.username,
            "employee_id": emp.employee_id,
            "designation": emp.designation,
            "profile_picture": request.build_absolute_uri(emp.profile_picture.url) if emp.profile_picture else None,
            "is_active": emp.is_active,
            "last_message": last_message.content if last_message else "",
            "last_message_time": last_message.timestamp.isoformat() if last_message else "",
            "unread_count": unread_count,
            "is_online": emp.is_online,
        })

    employees_data.sort(key=lambda x: x['last_message_time'] or '0001-01-01T00:00:00', reverse=True)

    messages_data = []
    if chat_with:
        messages = Message.objects.filter(
            Q(sender=current_employee, receiver=chat_with) |
            Q(sender=chat_with, receiver=current_employee)
        ).order_by("timestamp")
        
        messages_data = [
            {
                "uuid": str(msg.uuid),
                "sender": str(msg.sender.uuid),
                "sender_username": msg.sender.nickname if msg.sender.nickname else msg.sender.username,
                "receiver": str(msg.receiver.uuid),
                "profile": request.build_absolute_uri(msg.sender.profile_picture.url) if msg.sender.profile_picture else None,
                "content": msg.content,
                "timestamp": msg.timestamp.isoformat(),
                "is_read": msg.is_read,
            }
            for msg in messages
        ]

    response_data = {
        "current_employee": {
            "uuid": str(current_employee.uuid),
            "username": current_employee.nickname if current_employee.nickname else current_employee.username,
            "employee_id": current_employee.employee_id,
            "designation": current_employee.designation,
        },
        "employees": employees_data,
        "chat_with": {
            "uuid": str(chat_with.uuid),
            "username": chat_with.nickname if chat_with.nickname else chat_with.username,
            "designation": chat_with.designation,
        } if chat_with else None,
        "messages": messages_data,
    }

    return JsonResponse(response_data, safe=False)

# Mark messages as read
@login_required
def mark_messages_read(request, employee_uuid):
    current_employee = get_object_or_404(Employee, username=request.user.username)
    other_employee = get_object_or_404(Employee, uuid=employee_uuid)
    
    unread_messages = Message.objects.filter(
        sender=other_employee,
        receiver=current_employee,
        is_read=False
    )
    
    unread_messages.update(is_read=True)
    
    return JsonResponse({"status": "success", "marked_read": unread_messages.count()})

# Get fcm token and save in DB for Firebase notification
logger = logging.getLogger(__name__)

@csrf_exempt
@require_http_methods(["POST"])
def notification(request):
    try:
        # Ensure request has a body
        if not request.body:
            return JsonResponse({'status': 'error', 'detail': 'Empty request body'}, status=400)

        # Parse JSON
        try:
            data = json.loads(request.body.decode('utf-8'))
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'detail': 'Invalid JSON'}, status=400)

        token = data.get('token')
        if not token:
            return JsonResponse({'status': 'error', 'detail': 'FCM token missing'}, status=400)

        # Check authentication
        if not request.user.is_authenticated:
            return JsonResponse({'status': 'error', 'detail': 'Authentication required'}, status=401)

        # request.user is already Employee
        employee = request.user

        # Save token only if it changed
        if employee.fcm_token != token:
            employee.fcm_token = token
            employee.save(update_fields=['fcm_token'])
            logger.info(f"Updated FCM token for employee {employee.employee_id}")

        return JsonResponse({
            'status': 'success',
            'token': token,
            'employee_id': employee.employee_id
        })

    except Exception as e:
        logger.error(f"Error in notification endpoint: {str(e)}")
        return JsonResponse({'status': 'error', 'detail': str(e)}, status=500)

# Video Chat
def videocall(request):
    return render(request, 'video_chat.html', {'name': request.user.username})

# Video Chat Join
def videocalljoin(request):
    if request.method == 'POST':
        roomID = request.POST['room_id']
        return redirect('/chat/new_meeting/?roomID=' + roomID)
    return render(request, 'video_join.html')

# Generate Employee ID based on designation
@csrf_exempt
def generate_employee_id(request):
    try:
        if request.method != 'GET':
            return JsonResponse({'error': 'Method not allowed'}, status=405)
        
        designation = request.GET.get('designation', '').strip()
        
        if not designation:
            return JsonResponse({'error': 'Designation is required'}, status=400)
        
        prefix_map = {
            'Internship': 'I',
            'Trainee': 'T', 
            'Human Resources': 'HR',
            'Junior Associate Developer': 'NW',
            'Senior Associate Developer': 'NW'
        }
        
        prefix = prefix_map.get(designation, 'NW')
        
        last_employee = Employee.objects.filter(employee_id__startswith=prefix).order_by('-employee_id').first()
        
        if last_employee:
            last_id_str = last_employee.employee_id[len(prefix):]
            last_id_num = int(last_id_str)
            new_id = last_id_num + 1
        else:
            new_id = 1
        
        new_employee_id = f"{prefix}{new_id:03d}"
        
        return JsonResponse({'employee_id': new_employee_id})
        
    except Exception as e:
        return JsonResponse({'error': f'Server error: {str(e)}'}, status=500)

@login_required
def get_pending_leave_count(request):
    count = LeaveRequest.objects.filter(status='Pending').count()
    return JsonResponse({'count': count})

@login_required
def add_employee(request):
    return _add_user(request, EmployeeForm, "employee")

@login_required
def add_trainee(request):
    return _add_user(request, TraineeForm, "trainee")

@login_required
def add_intern(request):
    return _add_user(request, InternForm, "intern")

def _add_user(request, form_class, user_type):
    if request.method == "POST":
        try:
            
            form = form_class(request.POST, request.FILES)
            
            if not form.is_valid():
                error_dict = {}
                for field, errors in form.errors.items():
                    error_dict[field] = [str(error) for error in errors]
                
                return JsonResponse({
                    "success": False,
                    "error": error_dict
                }, status=400)

            with transaction.atomic():
                user = form.save(commit=False)
                
                # Set designation based on user type
                if user_type == "trainee":
                    user.designation = "Trainee"
                elif user_type == "intern":
                    user.designation = "Internship"
                
                if password := form.cleaned_data.get("password1"):
                    user.set_password(password)
                
                user.save()
                
                # Handle file uploads
                if 'pan_document' in request.FILES:
                    user.pan_document = request.FILES['pan_document']
                if 'aadhaar_document' in request.FILES:
                    user.aadhaar_document = request.FILES['aadhaar_document']
                if 'additional_document' in request.FILES:
                    user.additional_document = request.FILES['additional_document']
                
                user.save()

            return JsonResponse({
                "success": True,
                "message": f"{user_type.title()} {user.username} added successfully!"
            })
            
        except IntegrityError as e:
            logger.error(f"IntegrityError while adding {user_type}: {e}")
            error_message = "An error occurred while saving."
            if "username" in str(e):
                error_message = "Username already exists."
            elif "email" in str(e):
                error_message = "Email already exists."
            
            return JsonResponse({
                "success": False,
                "error": {"__all__": [error_message]}
            }, status=400)
            
        except Exception as e:
            logger.error(f"Unexpected error while adding {user_type}: {e}")
            import traceback
            print(f"Exception traceback: {traceback.format_exc()}")
            
            return JsonResponse({
                "success": False,
                "error": {"__all__": [f"An unexpected error occurred: {str(e)}"]}
            }, status=500)

    return JsonResponse({
        "success": False,
        "error": {"__all__": ["Invalid request method"]}
    }, status=405)

# Project home
def project_home(request):
    current_employee = Employee.objects.get(username = request.user.username)
    projects = ProjectName.objects.filter(members=current_employee)

    project_data = []
    for project in projects:
        project_data.append({
            'id': project.id,
            'name': project.name,
            'members': project.members.count()
        })

    return JsonResponse({'projects': project_data})

def project_message(request, project_id):
    current_employee = request.user
    project = get_object_or_404(ProjectName, id=project_id, members=current_employee)

    # Get all messages for this project
    project_messages = ProjectMessage.objects.filter(project=project).order_by('timestamp')
    
    messages_data = []
    for msg in project_messages:
        messages_data.append({
            'id': msg.id,
            'project_id': project_id,
            'sender_id': msg.sender_id,
            'sender_name': msg.sender.username,
            'p1': msg.p1 or '',
            'p2': msg.p2 or '',
            'p3': msg.p3 or '',
            'p4': msg.p4 or '',
            'timestamp': msg.timestamp.isoformat(),
        })

    return JsonResponse({
        'project_messages': messages_data, 
        'designation': current_employee.designation,
        'project_name': project.name,
        'can_edit': current_employee.designation in ['QA', 'Sr.Team Leader']
    })

@csrf_exempt
@require_http_methods(["PUT"])
def update_project_message(request, project_id):
    try:
        if not request.user.is_authenticated:
            return JsonResponse({'status': 'error', 'message': 'Authentication required'}, status=401)
        
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON data'}, status=400)
        
        row_index = data.get('index')
        field = data.get('field')
        value = data.get('value')
        
        if row_index is None or field is None or value is None:
            return JsonResponse({'status': 'error', 'message': 'Missing required fields'}, status=400)
        
        valid_fields = ['p1', 'p2', 'p3', 'p4']
        if field not in valid_fields:
            return JsonResponse({'status': 'error', 'message': f'Invalid field'}, status=400)
        
        # Get the project
        project = get_object_or_404(ProjectName, id=project_id, members=request.user)
        
        # Get all messages for this project
        project_messages = ProjectMessage.objects.filter(project=project).order_by('timestamp')
        
        # If no messages exist and we're trying to save to index 0, create a new message
        if not project_messages.exists() and row_index == 0:
            message = ProjectMessage.objects.create(
                project=project,
                sender=request.user,
                p1='',
                p2='',
                p3='',
                p4=''
            )
            # Set the field value
            setattr(message, field, value)
            message.save()
            return JsonResponse({'status': 'success', 'message': 'Created and updated successfully'})
        
        # If row_index is out of range but we're trying to create the first message
        if row_index >= len(project_messages):
            # Only allow creating new messages if user has permission
            if request.user.designation not in ['QA', 'Sr.Team Leader']:
                return JsonResponse({'status': 'error', 'message': 'Permission denied'}, status=403)
            
            # Create a new message
            message = ProjectMessage.objects.create(
                project=project,
                sender=request.user,
                p1='',
                p2='',
                p3='',
                p4=''
            )
            # Set the field value
            setattr(message, field, value)
            message.save()
            return JsonResponse({'status': 'success', 'message': 'Created and updated successfully'})
        
        # Normal case - update existing message
        message = project_messages[row_index]
        setattr(message, field, value)
        message.save()
        
        return JsonResponse({'status': 'success', 'message': 'Updated successfully'})
            
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
    
@csrf_exempt
@require_http_methods(["POST"])
def create_project_message(request, project_id):
    try:
        if not request.user.is_authenticated:
            return JsonResponse({'status': 'error', 'message': 'Authentication required'}, status=401)
        
        # Check if user has permission to create messages
        if request.user.designation not in ['QA', 'Sr.Team Leader']:
            return JsonResponse({'status': 'error', 'message': 'Permission denied'}, status=403)
        
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({'status': 'error', 'message': 'Invalid JSON data'}, status=400)
        
        # Get the project
        project = get_object_or_404(ProjectName, id=project_id, members=request.user)
        
        # Create new empty message
        message = ProjectMessage.objects.create(
            project=project,
            sender=request.user,
            p1='',
            p2='', 
            p3='',
            p4=''
        )
        
        return JsonResponse({
            'status': 'success', 
            'message': 'Message created successfully',
            'message_id': message.id
        })
            
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': f'Server error: {str(e)}'}, status=500)
     
@require_http_methods(["POST"])
def create_project(request):
    current_employee = request.user
    
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        # AJAX request
        project_name = request.POST.get("name")
        member_ids = request.POST.getlist("members")
        
        errors = {}
        
        # Validate group name
        if not project_name or not project_name.strip():
            errors['name'] = ['Project name is required.']
        elif len(project_name.strip()) < 3:
            errors['name'] = ['Project name must be at least 3 characters long.']
        
        if errors:
            return JsonResponse({
                'success': False,
                'message': 'Please correct the errors below.',
                'errors': errors
            }, status=400)
        
        try:
            # Check if group name already exists
            if ProjectName.objects.filter(name=project_name.strip()).exists():
                return JsonResponse({
                    'success': False,
                    'message': 'A project with this name already exists. Please choose a different name.'
                }, status=400)
            
            # Create group
            group = ProjectName.objects.create(
                name=project_name.strip(),
                created_by=current_employee
            )
            
            # Add members if any selected
            if member_ids:
                # Add current user as a member automatically
                member_ids.append(str(current_employee.id))
                members = Employee.objects.filter(id__in=member_ids)
                group.members.add(*members)
            else:
                # Add only current user if no members selected
                group.members.add(current_employee)
            
            return JsonResponse({
                'success': True,
                'message': f'Project "{group.name}" created successfully!',
                'group_id': group.id,
                'project_name': group.name
            })
            
        except Exception as e:
            print(f"Error creating project: {str(e)}")
            return JsonResponse({
                'success': False,
                'message': 'An error occurred while creating the project. Please try again.'
            }, status=500)
    
    else:
        # Non-AJAX request (fallback)
        project_name = request.POST.get("name")
        member_ids = request.POST.getlist("members")
        
        if project_name:
            group = ProjectName.objects.create(
                name=project_name,
                created_by=current_employee
            )
            
            if member_ids:
                group.members.add(*Employee.objects.filter(id__in=member_ids))
            # For non-AJAX, you might want to redirect or show a message
            employees = Employee.objects.exclude(id=current_employee.id)
            return render(request, "create_project_for_testing.html", {
                "employees": employees,
                "success_message": f'project "{group.name}" created successfully!'
            })
        
        employees = Employee.objects.exclude(id=current_employee.id)
        return render(request, "create_project_for_testing.html", {"employees": employees})

def check_banck_ifsc(request):
    bank_ifsc = request.GET.get('bank_ifsc', '')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(bank_ifsc=bank_ifsc)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_phone(request):
    phone = request.GET.get('phone')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(phone=phone)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

def check_emergency_contact(request):
    emergency_contact = request.GET.get('emergency_contact')
    current_uuid = request.GET.get('current_uuid')
    
    queryset = Employee.objects.filter(emergency_contact=emergency_contact)
    if current_uuid:
        queryset = queryset.exclude(uuid=current_uuid)
    
    return JsonResponse({'exists': queryset.exists()})

@login_required
def get_unread_counts(request):
    current_employee = Employee.objects.get(username=request.user.username)
    employees = Employee.objects.exclude(uuid=current_employee.uuid)

    unread_data = {}
    for emp in employees:
        unread_count = Message.objects.filter(
            sender=emp,
            receiver=current_employee,
            is_read=False
        ).count()
        unread_data[str(emp.uuid)] = unread_count

    return JsonResponse(unread_data)

@login_required
def general_post_data(request):
    if request.method == 'POST':
        if 'text' in request.POST:
            form = GeneralPostForm(request.POST, request.FILES)
            if form.is_valid():
                post = form.save(commit=False)
                post.employee = request.user
                post.save()
                
                # Get the proper employee name (nickname or username)
                employee_name = post.employee.nickname if post.employee.nickname else post.employee.username
                
                return JsonResponse({
                    'success': True,
                    'post': {
                        'id': post.id,
                        'employee': employee_name,
                        'profile_picture': post.employee.profile_picture.url if post.employee.profile_picture else '/static/images/default_user.png',
                        'text': post.text,
                        'image': post.image.url if post.image else None,
                        'file': post.file.url if post.file else None,
                        'created_at': post.created_at.isoformat(),
                        'likes_count': 0,
                        'is_liked': False,  # Add this field
                        'comments': []
                    }
                })
            else:
                return JsonResponse({'success': False, 'errors': form.errors})
    
    else:
        # GET request - return all posts
        posts = GeneralPost.objects.all().order_by('-created_at')
        
        posts_data = []
        for post in posts:
            # Check if current user liked this post
            is_liked = post.likes.filter(employee=request.user).exists()
            
            # Get proper employee name
            employee_name = post.employee.nickname if post.employee.nickname else post.employee.username
            
            # Get comments for this post
            comments_data = []
            for comment in post.comments.all().order_by('created_at'):
                # Get proper commenter name
                commenter_name = comment.employee.nickname if comment.employee.nickname else comment.employee.username
                
                comments_data.append({
                    'employee': commenter_name,
                    'profile_picture': comment.employee.profile_picture.url if comment.employee.profile_picture else '/static/images/default_user.png',
                    'text': comment.text,
                    'created_at': comment.created_at.isoformat()
                })
            
            posts_data.append({
                'id': post.id,
                'employee': employee_name,
                'profile_picture': post.employee.profile_picture.url if post.employee.profile_picture else '/static/images/default_user.png',
                'text': post.text,
                'image': post.image.url if post.image else None,
                'file': post.file.url if post.file else None,
                'created_at': post.created_at.isoformat(),
                'likes_count': post.likes.count(),
                'is_liked': is_liked,  # Add this field
                'comments': comments_data
            })
        
        return JsonResponse({
            'success': True,
            'posts': posts_data
        })
    
@login_required
def like_post(request):
    if request.method == 'POST':
        try:
            # Try to parse JSON data
            if request.content_type == 'application/json':
                data = json.loads(request.body)
                post_id = data.get('post_id')
            else:
                # Fallback to form data
                post_id = request.POST.get('post_id')
            
            if not post_id:
                return JsonResponse({'success': False, 'error': 'Post ID is required'})
            
            post = GeneralPost.objects.get(id=post_id)
            like, created = GeneralPostLike.objects.get_or_create(
                post=post, 
                employee=request.user
            )
            
            if not created:
                like.delete()
                liked = False
            else:
                liked = True
            
            return JsonResponse({
                'success': True,
                'liked': liked,
                'likes_count': post.likes.count()
            })
            
        except GeneralPost.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Post not found'})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)})

@login_required
def add_comment(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            post_id = data.get('post_id')
            text = data.get('text')
            
            if not post_id or not text:
                return JsonResponse({'success': False, 'error': 'Post ID and text are required'})
            
            post = GeneralPost.objects.get(id=post_id)
            comment = GeneralPostComment.objects.create(
                post=post,
                employee=request.user,
                text=text
            )
            
            # Get proper employee name
            employee_name = comment.employee.nickname if comment.employee.nickname else comment.employee.username
            
            return JsonResponse({
                'success': True,
                'comment': {
                    'employee': employee_name,
                    'profile_picture': comment.employee.profile_picture.url if comment.employee.profile_picture else '/static/images/default_user.png',
                    'text': comment.text,
                    'created_at': comment.created_at.isoformat()
                }
            })
        except GeneralPost.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Post not found'})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)})
                
@login_required
def main_employee_dashboard(request):
    current_employee = get_object_or_404(Employee, uuid=request.user.uuid)
    today = datetime.now().date()

    # Show only Last leave request record
    last_leave = LeaveRequest.objects.filter(employee = current_employee).order_by('-applied_on').first()

    # Show only Next Holiday
    next_holiday = GovernmentHoliday.objects.filter(date__gte=today).order_by('date').first()

    # Show mini view of employee
    employee_profile = Employee.objects.get(uuid = current_employee.uuid)

    # Show Employee's previous month attendance in graph view
    first_day_current_month = today.replace(day=1)
    last_day_previous_month = first_day_current_month - relativedelta(days=1)
    first_day_pervious_month = last_day_previous_month.replace(day=1)

    employee_attendance = Attendance.objects.filter(employee = current_employee, login_date__gte = first_day_pervious_month, login_date__lte = last_day_previous_month).order_by('login_date', 'login_time')

    leave_data = None
    if last_leave:
        leave_data = {
            'leave_type': last_leave.leave_type,
            'leave_category': last_leave.leave_category,
            'date': last_leave.start_date.strftime('%d-%m-%Y'),
            'status': last_leave.status,
        }

    holiday_data = None
    if next_holiday:
        holiday_data = {
            'title': next_holiday.title,
            'date': next_holiday.date,
            'reason': next_holiday.reason,
        }

    employee_profile_data = None
    if employee_profile:
        employee_profile_data = {
            'profile_image': employee_profile.profile_picture.url,
            'nickname': employee_profile.nickname if employee_profile.nickname else employee_profile.username,
            'designation': employee_profile.designation,
            'phone_number': employee_profile.phone,
            'email': employee_profile.personal_email,
            'employee_id': employee_profile.employee_id,
            'date_of_joining': employee_profile.date_of_joining,
            'experience': employee_profile.calculate_experience(),
        }

    # Function to convert time string to decimal hours
    def time_string_to_hours(time_str):
        if not time_str:
            return 0.0
        
        try:
            # Remove any extra spaces and split by h, m, s
            time_str = time_str.strip()
            hours = 0
            minutes = 0
            seconds = 0

            # Extract hours
            if 'h' in time_str:
                hours_part = time_str.split('h')[0]
                hours = float(hours_part.strip())
                time_str = time_str.split('h', 1)[1]

            # Extract minutes
            if 'm' in time_str:
                minutes_part = time_str.split('m')[0]
                minutes = float(minutes_part.strip())
                time_str = time_str.split('m', 1)[1]

            # Extract seconds
            if 's' in time_str:
                seconds_part = time_str.split('s')[0]
                seconds = float(seconds_part.strip())

            # Convert to decimal hours
            total_hours = hours + (minutes / 60) + (seconds / 3600)
            return round(total_hours, 2)
        
        except (ValueError, AttributeError, IndexError):
            return 0.0

    # Function to calculate permission hours from permission times
    def calculate_permission_hours(permission_start, permission_end):
        if not permission_start or not permission_end:
            return 0.0
        
        try:
            # If times are already time objects
            if isinstance(permission_start, str):
                # Parse string time (assuming format like "HH:MM:SS" or "HH:MM")
                start_parts = permission_start.split(':')
                end_parts = permission_end.split(':')
                
                start_hours = int(start_parts[0])
                start_minutes = int(start_parts[1]) if len(start_parts) > 1 else 0
                start_seconds = int(start_parts[2]) if len(start_parts) > 2 else 0
                
                end_hours = int(end_parts[0])
                end_minutes = int(end_parts[1]) if len(end_parts) > 1 else 0
                end_seconds = int(end_parts[2]) if len(end_parts) > 2 else 0
            else:
                # If they're time objects
                start_hours = permission_start.hour
                start_minutes = permission_start.minute
                start_seconds = permission_start.second
                
                end_hours = permission_end.hour
                end_minutes = permission_end.minute
                end_seconds = permission_end.second

            # Calculate total minutes
            start_total_minutes = start_hours * 60 + start_minutes + start_seconds / 60
            end_total_minutes = end_hours * 60 + end_minutes + end_seconds / 60
            
            # Calculate difference in hours
            permission_hours = (end_total_minutes - start_total_minutes) / 60
            
            # Return 0 if negative (invalid time range)
            return max(0.0, round(permission_hours, 2))
            
        except (ValueError, AttributeError, IndexError, TypeError):
            return 0.0

    # Group attendance records by date
    attendance_by_date = {}
    for attendance in employee_attendance:
        date_str = attendance.login_date.isoformat()
        if date_str not in attendance_by_date:
            attendance_by_date[date_str] = []
        attendance_by_date[date_str].append(attendance)

    # Prepare data for chart
    attendance_chart_data = {
        'labels': [], # Dates
        'work_hours': [], # Total work hours
        'leave_days': [], # Leave days (0 for work days, 1 for leave)
        'permission_hours': [], # Permission hours
        'dates': [], # Full date string for tooltips
    }

    # Create a date range for the entire previous month
    current_date = first_day_pervious_month
    while current_date <= last_day_previous_month:
        date_str = current_date.isoformat()  # Fixed: was current_employee.isoformat()
        attendance_chart_data['labels'].append(current_date.strftime('%d-%b'))
        attendance_chart_data['dates'].append(current_date.strftime('%Y-%m-%d'))

        # Check if we have attendance for this date
        if date_str in attendance_by_date:
            records = attendance_by_date[date_str]

            # Take the last record of the day
            last_record = records[-1]

            # Convert total duration to hours
            total_hours = time_string_to_hours(last_record.total)
            attendance_chart_data['work_hours'].append(total_hours)

            # Check for leave
            if last_record.leave_category:
                attendance_chart_data['leave_days'].append(1)
            else:
                attendance_chart_data['leave_days'].append(0)

            # Calculate permission hours
            permission_hours = calculate_permission_hours(
                last_record.permission_start_time, 
                last_record.permission_end_time
            )
            attendance_chart_data['permission_hours'].append(permission_hours)

        else:
            # No attendance record - could be weekend, holiday, or absent
            # Check if it's a weekend
            if current_date.weekday() >= 5: # 5=Saturday, 6=Sunday
                attendance_chart_data['work_hours'].append(0)
                attendance_chart_data['leave_days'].append(0)
                attendance_chart_data['permission_hours'].append(0)
            else:
                # Weekday with no attendance - mark as absent
                attendance_chart_data['work_hours'].append(0)
                attendance_chart_data['leave_days'].append(1)
                attendance_chart_data['permission_hours'].append(0)

        current_date += relativedelta(days=1)

    return JsonResponse({
        'leave': leave_data,
        'holiday': holiday_data,
        'employee': employee_profile_data,
        'attendance': attendance_chart_data,
        })

@csrf_exempt
def add_government_holiday(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            
            holiday_title = data.get('holidayTitle')
            holiday_date = data.get('holidayDate')
            reason = data.get('reason')
            
            if not holiday_title or not holiday_date:
                return JsonResponse({
                    'success': False, 
                    'message': 'Holiday title and date are required'
                })
            
            holiday = GovernmentHoliday(
                title=holiday_title,
                date=holiday_date,
                reason=reason,
            )
            holiday.save()
            
            return JsonResponse({
                'success': True, 
                'message': 'Holiday added successfully!'
            })
            
        except Exception as e:
            return JsonResponse({
                'success': False, 
                'message': f'Error: {str(e)}'
            })
    
    return JsonResponse({'success': False, 'message': 'Invalid request method'})


