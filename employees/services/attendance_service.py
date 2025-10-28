from django.utils import timezone
from ..models import Attendance

def mark_login(employee):
    # Check if there's already an attendance record for today without logout
    existing_record = Attendance.objects.filter(
        employee=employee,
        login_date=timezone.localdate(),
        logout_time__isnull=True
    ).first()
    
    if existing_record:
        return existing_record
    else:
        # Create new record if none exists
        attendance = Attendance.objects.create(
            employee=employee,
            login_date=timezone.localdate(),
            login_time=timezone.localtime().time()
        )
        return attendance

def mark_logout(employee):
    record = Attendance.objects.filter(
        employee=employee,
        login_date=timezone.localdate(),
        logout_time__isnull=True
    ).order_by("-login_time").first()
    
    if record:
        record.logout_time = timezone.localtime().time()
        record.save()
        return record
    return None