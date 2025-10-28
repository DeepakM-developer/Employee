from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import date, timedelta
from django.db.models import Q
from django.core.mail import mail_admins
import logging
from employees.models import (
    Employee,
    Attendance,
    LeaveRequest,
    Complaint,
    AdminAttendance,
    GovernmentHoliday
)

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Execute all daily maintenance tasks at 2 AM'

    def handle(self, *args, **options):
        """Main entry point for the command"""
        start_time = timezone.now()
        logger.info(f"Starting daily maintenance at {start_time}")
        
        try:
            # Execute all tasks in sequence
            self.create_todays_attendance()
            self.process_pending_leaves()
            self.escalate_old_complaints()
            self.reset_admin_attendance()
            self.check_holidays()
            self.reset_leave_balances_if_new_year()
            
            duration = timezone.now() - start_time
            logger.info(f" All tasks completed successfully in {duration.total_seconds():.2f} seconds")
        except Exception as e:
            logger.error(f" Daily update failed: {str(e)}", exc_info=True)
            self.notify_admins(f"Daily Update Failed: {str(e)}")
            raise

    def create_todays_attendance(self):
        """Create attendance records for all employees for today"""
        today = date.today()
        
        # Skip if today is a holiday
        if GovernmentHoliday.objects.filter(date=today).exists():
            logger.info("Skipping attendance creation - Today is a holiday")
            return
            
        employees = Employee.objects.filter(is_active=True)
        count = 0
        
        for employee in employees:
            # Create only if doesn't exist
            _, created = Attendance.objects.get_or_create(
                employee=employee,
                date=today,
                defaults={
                    'morning_late_login': False,
                    'afternoon_late_login': False
                }
            )
            if created:
                count += 1
                
        logger.info(f"Created {count} new attendance records for {today}")

    def process_pending_leaves(self):
        """Auto-process leave requests that meet certain criteria"""
        today = date.today()
        
        # Auto-approve short permissions for today
        short_permissions = LeaveRequest.objects.filter(
            leave_type='Short-Permission',
            status='Pending',
            start_date=today
        )
        
        approved = 0
        for leave in short_permissions:
            # Add your business rules here
            if leave.employee.casual_leave_balance > 0:
                leave.status = 'Approved'
                leave.save()
                approved += 1
                logger.info(f"Approved short permission for {leave.employee.username}")
        
        logger.info(f"Processed {approved} short permission requests")

    def escalate_old_complaints(self):
        """Increase priority of old unresolved complaints"""
        old_threshold = timezone.now() - timedelta(days=2)
        
        complaints = Complaint.objects.filter(
            status__in=['Pending', 'In Progress'],
            created_at__lt=old_threshold,
            priority__in=['Low', 'Medium']
        )
        
        escalated = 0
        for complaint in complaints:
            if complaint.priority == 'Low':
                complaint.priority = 'Medium'
            elif complaint.priority == 'Medium':
                complaint.priority = 'High'
            complaint.save()
            escalated += 1
            
        logger.info(f"Escalated priority for {escalated} complaints")

    def reset_admin_attendance(self):
        """Ensure admin attendance records are properly closed"""
        yesterday = date.today() - timedelta(days=1)
        
        # Find admin sessions not closed yesterday
        open_sessions = AdminAttendance.objects.filter(
            login_time__date=yesterday,
            logout_time__isnull=True
        )
        
        for session in open_sessions:
            # Set logout time to end of day if missing
            session.logout_time = timezone.make_aware(
                datetime.combine(yesterday, time.max)
            )
            session.save()
            logger.info(f"Closed admin session for {session.admin.username}")

    def check_holidays(self):
        """Check and log upcoming holidays"""
        next_week = date.today() + timedelta(days=7)
        upcoming = GovernmentHoliday.objects.filter(
            date__gte=date.today(),
            date__lte=next_week
        )
        
        if upcoming.exists():
            logger.info(f"Upcoming holidays: {', '.join(h.title for h in upcoming)}")

    def reset_leave_balances_if_new_year(self):
        """Reset leave balances on January 1st"""
        today = date.today()
        if today.month == 1 and today.day == 1:
            updated = Employee.objects.filter(is_active=True).update(
                casual_leave_balance=12,
                sick_leave_balance=3
            )
            logger.info(f"Reset leave balances for {updated} employees")

    def notify_admins(self, message):
        """Send email notification to admins"""
        try:
            mail_admins(
                subject="Employee Portal Daily Update Error",
                message=message,
                fail_silently=True
            )
        except Exception as e:
            logger.error(f"Failed to send admin notification: {str(e)}")