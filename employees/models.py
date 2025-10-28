from django.contrib.auth.models import AbstractUser  
from django.db import models  
from datetime import date
from django.db import models
from django.contrib.auth.models import AbstractUser
from uuid import uuid4
from datetime import date
from django.utils import timezone
from django.contrib.auth import get_user_model
from django.utils.timezone import now, localtime
from django.conf import settings
from django.dispatch import receiver
from django.db.models.signals import post_save

class Employee(AbstractUser):

    designation_choices = (
        ('Internship', 'Internship'),
        ('Trainee', 'Trainee'),
        ('Human Resources', 'Human Resources'),
        ('Junior Associate Developer', 'Junior Associate Developer'),
        ('Senior Associate Developer', 'Senior Associate Developer'),
    )

    grade_choices = (
        ('Grade I', 'Grade I'),
        ('Grade II', 'Grade II'),
        ('Grade III', 'Grade III'),
        ('Grace IV', 'Grace IV')
    )

    uuid = models.UUIDField(default=uuid4, editable=False, unique=True)
    employee_id = models.CharField(max_length=10, unique=True, blank=True, null=True)
    date_of_joining = models.DateField(null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    designation = models.CharField(max_length=200, null=True, blank=True)
    phone = models.CharField(max_length=15, null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    employee_salary = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    pan_no = models.CharField(max_length=10, unique=True, null=True, blank=True)
    aadhaar_no = models.CharField(max_length=12, unique=True, null=True, blank=True)
    bank_account_no = models.CharField(max_length=30, unique=True, null=True, blank=True)
    casual_leave_balance = models.IntegerField(default=12)
    sick_leave_balance = models.IntegerField(default=3)
    emergency_contact = models.CharField(max_length=15, null=True, blank=True)
    profile_picture = models.ImageField(default='profiles/default.png', upload_to='profiles/', null=True, blank=True)
    pan_document = models.FileField(upload_to='documents/pan/', null=True, blank=True)
    aadhaar_document = models.FileField(upload_to='documents/aadhaar/', null=True, blank=True)
    additional_document = models.FileField(upload_to='documents/additional/', null=True, blank=True)


    gender = models.CharField(max_length=10, null=True, blank=True)
    father_name = models.CharField(max_length=100, null=True, blank=True)
    marital_status = models.CharField(max_length=20, null=True, blank=True)
    personal_email = models.EmailField(null=True, blank=True)
    current_address = models.TextField(null=True, blank=True)
    permanent_address = models.TextField(null=True, blank=True)
    ug_degree = models.CharField(max_length=100, null=True, blank=True)
    pg_degree = models.CharField(max_length=100, null=True, blank=True)
    driving_license = models.CharField(max_length=20, null=True, blank=True)
    blood_group = models.CharField(max_length=3, null=True, blank=True)
    emergency_contact_name = models.CharField(max_length=100, null=True, blank=True)
    emergency_relation = models.CharField(max_length=50, null=True, blank=True)
    bank_name = models.TextField(max_length=100, null=True, blank=True)
    bank_branch = models.TextField(max_length=100, null=True, blank=True)
    bank_ifsc = models.CharField(max_length=20, null=True, blank=True)
    grade = models.CharField(max_length=10, choices=grade_choices, null=True, blank=True)
    nickname = models.CharField(max_length=255, null=True, blank=True)

    # To send notification using firebase
    fcm_token = models.TextField(null=True, blank=True)
    is_online = models.BooleanField(default=False)

    def __str__(self):
        return self.username

    def calculate_experience(self):
        if self.date_of_joining:
            today = date.today()
            delta = today - self.date_of_joining

            # Total days calculation
            days = delta.days
            
            # Convert days to months and years
            years = days // 365
            months = (days % 365) // 30
            days = (days % 365) % 30

            # If days exceed 30, convert to months
            if days >= 30:
                months += days // 30
                days = days % 30
            
            # If months exceed 12, convert to years
            if months >= 12:
                years += months // 12
                months = months % 12

            experience = []
            if years > 0:
                experience.append(f"{years} year{'s' if years > 1 else ''}")
            if months > 0:
                experience.append(f"{months} month{'s' if months > 1 else ''}")
            if days > 0:
                experience.append(f"{days} day{'s' if days > 1 else ''}")

            return " ".join(experience) if experience else "N/A"
        return "N/A"
    
    def save(self, *args, **kwargs):
        if not self.employee_id:
            prefix_map = {
                'Internship': 'I',
                'Trainee': 'T',
                'Human Resources': 'HR',
                'Junior Associate Developer': 'NW',
                'Senior Associate Developer': 'NW'
            }
            
            prefix = prefix_map.get(self.designation, 'NW')
            
            last_employee = Employee.objects.filter(employee_id__startswith=prefix).order_by('-employee_id').first()
            if last_employee:
                last_id_num = int(last_employee.employee_id[len(prefix):])
                new_id = last_id_num + 1
            else:
                new_id = 1

            self.employee_id = f"{prefix}{new_id:03d}"

        super().save(*args, **kwargs)

Employee = get_user_model()

# Attendance   
class Attendance(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE)
    login_date = models.DateField(default=timezone.now, null=True, blank=True)
    login_time = models.TimeField(default=timezone.now, null=True, blank=True)
    morning_in = models.TimeField(default=timezone.now, null=True, blank=True)
    morning_out = models.TimeField(default=timezone.now, null=True, blank=True)
    morning_duration = models.CharField(max_length=200, null=True, blank=True)
    morning_status = models.CharField(max_length=200, null=True, blank=True)
    logout_time = models.TimeField(null=True, blank=True)
    afternoon_in = models.TimeField(default=timezone.now, null=True, blank=True)
    afternoon_out = models.TimeField(default=timezone.now, null=True, blank=True)
    afternoon_duration = models.CharField(max_length=200, null=True, blank=True)
    afternoon_status = models.CharField(max_length=200, null=True, blank=True)
    total = models.CharField(max_length=200, null=True, blank=True)
    daily_task = models.TextField(null=True, blank=True)
    leave_category = models.CharField(max_length=200, null=True, blank=True)
    permission_start_time = models.TimeField(null=True, blank=True)
    permission_end_time = models.TimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.employee.employee_id} - {self.employee.username} | {self.login_date}"

class ProfileVisit(models.Model):
    visitor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="visits_made")
    visited = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="visits_received")
    timestamp = models.DateTimeField(auto_now_add=True)

Employee = get_user_model()

class LeaveRequest(models.Model):
    LEAVE_TYPE_CHOICES = [
        ('Full-Day', 'Full-Day Leave'),
        ('Short-Permission', 'Short Permission'),
    ]

    LEAVE_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
    ]
    LEAVE_CATEGORY_CHOICES = [
    ('Casual', 'Casual Leave'),
    ('Sick', 'Sick Leave'),
    ]

    leave_category = models.CharField(
        max_length=10,
        choices=LEAVE_CATEGORY_CHOICES,
        null=True,
        blank=True
    )

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE)
    leave_type = models.CharField(max_length=20, choices=LEAVE_TYPE_CHOICES, default='Full-Day')
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)  
    permission_start_time = models.TimeField(null=True, blank=True)  
    permission_end_time = models.TimeField(null=True, blank=True)  
    reason = models.TextField()
    status = models.CharField(max_length=10, choices=LEAVE_STATUS_CHOICES, default='Pending')
    applied_on = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        if self.leave_type == "Full-Day":
            return f"{self.employee.username} - Full-Day Leave ({self.start_date} to {self.end_date}) - {self.status}"
        else:
            return f"{self.employee.username} - Short Permission ({self.start_date} {self.permission_start_time} to {self.permission_end_time}) - {self.status}"

User = get_user_model()

# One to on chat
class Message(models.Model):
    uuid = models.UUIDField(default=uuid4, editable=False, unique=True)
    sender = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.sender.username} to {self.receiver.username}: {self.content[:50]}"

User = get_user_model()

# Group Name
class GroupChat(models.Model):
    name = models.CharField(max_length=255)
    members = models.ManyToManyField(User, related_name="group_chats")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="group_created")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

# Group chat messages
class GroupMessage(models.Model):
    group = models.ForeignKey(GroupChat, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    text = models.TextField()
    file = models.FileField(upload_to="group_files/", blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.group} - {self.sender}: {self.text}"

# Add this model to track read status
class GroupMessageReadStatus(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    message = models.ForeignKey(GroupMessage, on_delete=models.CASCADE)
    read_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'message']

User = get_user_model()

class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    post = models.ForeignKey('GeneralPost', on_delete=models.CASCADE)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

class Complaint(models.Model):
    CATEGORY_CHOICES = [
        ('Payroll Issue', 'Payroll Issue'),
        ('Leave Issue', 'Leave Issue'),
        ('Discrimination', 'Discrimination'),
        ('Management Issue', 'Management Issue'),
        ('Infrastructure Problem', 'Infrastructure Problem'),
        ('IT Issue', 'IT Issue'),
        ('Harassment', 'Harassment'),
        ('Other', 'Other'),
    ]

    PRIORITY_CHOICES = [
        ('Low', 'Low'),
        ('Medium', 'Medium'),
        ('High', 'High'),
        ('Critical', 'Critical'),
    ]

    
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Resolved', 'Resolved'),
    ]

    employee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES)
    description = models.TextField()
    file = models.FileField(upload_to='complaints/', null=True, blank=True)
    anonymous = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        if self.anonymous:
            return f"Anonymous Complaint ({self.get_category_display()})"
        return f"{self.employee.username} - {self.get_category_display()}"

class GeneralPost(models.Model):
    employee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    text = models.TextField(null=True, blank=True)
    image = models.ImageField(upload_to='general_posts/', null=True, blank=True)
    file = models.FileField(upload_to='general_posts/files/', null=True, blank=True)
    created_at = models.DateTimeField(default=now)

    def __str__(self):
        return f"{self.employee.username} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"
    
    def notify_users(self):
        # Get all users except the post creator
        users = User.objects.exclude(id=self.employee.id)
        for user in users:
            Notification.objects.create(user=user, post=self)

@receiver(post_save, sender=GeneralPost)
def create_post_notifications(sender, instance, created, **kwargs):
    if created:
        instance.notify_users()

class GeneralPostLike(models.Model):
    post = models.ForeignKey(GeneralPost, on_delete=models.CASCADE, related_name='likes')
    employee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)

class GeneralPostComment(models.Model):
    post = models.ForeignKey(GeneralPost, on_delete=models.CASCADE, related_name='comments')
    employee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    text = models.TextField()
    created_at = models.DateTimeField(default=now)

# Holiday List
class GovernmentHoliday(models.Model):
    title = models.CharField(max_length=100)
    date = models.DateField()
    reason = models.TextField()

    def __str__(self):
        return f"{self.date}:{self.title} - {self.reason}"

User = get_user_model()

class AdminAttendance(models.Model):
    SESSION_CHOICES = [
        ('morning', 'Morning Session'),
        ('afternoon', 'Afternoon Session'),
    ]

    admin = models.ForeignKey(User, on_delete=models.CASCADE)
    login_time = models.DateTimeField(default=now)
    logout_time = models.DateTimeField(null=True, blank=True)
    session = models.CharField(max_length=10, choices=SESSION_CHOICES, default='morning')
    status = models.CharField(max_length=10, default="On Time")

    def __str__(self):
        return f"{self.admin.username} - {self.session} - {self.login_time}"
    
    
    @property
    def duration(self):
        if self.login_time and self.logout_time:
            duration = localtime(self.logout_time) - localtime(self.login_time)
            
            # Convert to hours and minutes
            total_seconds = duration.total_seconds()
            hours = int(total_seconds // 3600)
            minutes = int((total_seconds % 3600) // 60)
            
            return f"{hours}:{minutes:02d} Hours"
        return "-"
    
    def __str__(self):
        return f"{self.admin.username} - {self.session} - {self.login_time}"

# Project Name
class ProjectName(models.Model):
    name = models.CharField(max_length=255)
    members = models.ManyToManyField(User, related_name="projects")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="projects_created")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class ProjectMessage(models.Model):
    project = models.ForeignKey(ProjectName, on_delete=models.CASCADE, related_name="messages")
    p1 = models.TextField(blank=True, null=True)
    p2 = models.TextField(blank=True, null=True)
    p3 = models.TextField(blank=True, null=True)
    p4 = models.TextField(blank=True, null=True)
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    file = models.FileField(upload_to="project_files/", blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.project} - {self.sender}"