from django.utils.html import format_html
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import AuthenticationForm
from django.core.exceptions import ValidationError
from .models import *
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.cache import cache
import logging

class CustomAdminAuthenticationForm(AuthenticationForm):
    def confirm_login_allowed(self, user):
        """ Allow only superusers to log in to the admin panel """
        if not user.is_superuser:
            raise ValidationError("You are not allowed to access the admin panel.")

class EmployeeInline(admin.TabularInline):
    """ Allows adding employees to a group directly in the group admin page """
    model = Employee.groups.through
    extra = 1

class CustomEmployeeAdmin(UserAdmin):
    list_display = ('username', 'employee_id', 'email', 'phone', 'emergency_contact', 
                   'profile_img', 'documents_status', 'is_staff', 'is_active')
    search_fields = ('username', 'employee_id', 'email', 'phone', 'emergency_contact')
    ordering = ('username',)
    readonly_fields = ('documents_status',)

    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Employee Details', {'fields': (
            'employee_id', 'email', 'designation', 'employee_salary', 
            'date_of_joining', 'date_of_birth', 'phone', 'address', 'pan_no', 'pan_document', 'aadhaar_no', 
            'aadhaar_document', 'bank_account_no', 'emergency_contact', 'profile_picture', 'gender', 
            'father_name', 'marital_status', 'personal_email', 'current_address', 'permanent_address', 
            'ug_degree', 'pg_degree', 'driving_license', 'blood_group', 'emergency_contact_name', 
            'emergency_relation', 'bank_name', 'bank_branch', 'bank_ifsc', 'additional_document'
        )}),
        ('Documents Status', {'fields': ('documents_status',)}),
        ('Permissions', {'fields': ('is_staff', 'is_active', 'is_superuser', 'groups', 'user_permissions')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'username', 'password1', 'password2', 'employee_id', 'email', 'first_name', 'last_name', 
                'pan_no', 'pan_document', 'aadhaar_no', 'aadhaar_document', 'bank_account_no', 'address', 
                'emergency_contact', 'profile_picture', 'gender', 'father_name', 'marital_status', 
                'personal_email', 'current_address', 'permanent_address', 'ug_degree', 'pg_degree', 
                'driving_license', 'blood_group', 'emergency_contact_name', 'emergency_relation', 
                'bank_name', 'bank_branch', 'bank_ifsc', 'additional_document'
            )},
        ),
    )

    def profile_img(self, obj):
        """ Display profile picture in the admin panel """
        if obj.profile_picture:
            return format_html('<img src="{}" width="50" height="50" style="border-radius: 50%;">', obj.profile_picture.url)
        return "No Image"

    profile_img.short_description = "Profile Picture"

    def documents_status(self, obj):
        """ Display document upload status with download links """
        docs = []
        if obj.pan_document:
            docs.append(format_html('<a href="{}" target="_blank">PAN Document</a>', obj.pan_document.url))
        else:
            docs.append("PAN Document: Missing")
            
        if obj.aadhaar_document:
            docs.append(format_html('<a href="{}" target="_blank">Aadhaar Document</a>', obj.aadhaar_document.url))
        else:
            docs.append("Aadhaar Document: Missing")
            
        if obj.additional_document:
            docs.append(format_html('<a href="{}" target="_blank">Additional Document</a>', obj.additional_document.url))
        else:
            docs.append("Additional Document: Missing")
            
        return format_html('<br>'.join(docs))
    
    documents_status.short_description = "Documents"

    def has_permission(self, request):
        """ Block normal employees from accessing admin panel """
        return request.user.is_superuser
    
@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = (
        'employee',
        'login_date',
        'morning_in',
        'morning_out',
        'afternoon_in',
        'afternoon_out',
        'daily_task'
    )
    search_fields = ('employee__username', 'login_date')
    list_filter = ('login_date', 'employee')

class LeaveRequestAdmin(admin.ModelAdmin):
    list_display = ('employee', 'start_date', 'end_date', 'reason', 'status')
    list_filter = ('status',)

    actions = ['approve_leave'] 

    @admin.action(description="Approve selected leave requests")
    def approve_leave(self, request, queryset):
        logging.warning(" DEBUG: approve_leave triggered!")

        for leave in queryset:
            if leave.status != 'Approved' and leave.leave_type == 'Full-Day':
                employee = leave.employee
                num_days = (leave.end_date - leave.start_date).days + 1

                if leave.leave_category:
                    leave_category_lower = leave.leave_category.strip().lower()

                    if leave_category_lower == 'casual' and employee.casual_leave_balance >= num_days:
                        employee.casual_leave_balance -= num_days
                        employee.save()

                    elif leave_category_lower == 'sick' and employee.sick_leave_balance >= num_days:
                        employee.sick_leave_balance -= num_days
                        employee.save()

                    leave.status = 'Approved'
                    leave.save()

        self.message_user(request, "Leave(s) approved successfully!")

@admin.register(LeaveRequest)
class CustomLeaveRequestAdmin(LeaveRequestAdmin):
    pass

@receiver(post_save, sender=LeaveRequest)
def refresh_leave_status(sender, instance, **kwargs):
    cache.clear()

admin.site.register(Employee, CustomEmployeeAdmin)

class GroupChatAdmin(admin.ModelAdmin):
    list_display = ("name", "created_at")
    filter_horizontal = ("members",) 

admin.site.register(GroupChat, GroupChatAdmin)
admin.site.register(GroupMessage)

class ComplaintAdmin(admin.ModelAdmin):
    list_display = ('employee', 'category', 'priority', 'status', 'created_at')
    list_filter = ('category', 'priority', 'status', 'created_at')
    search_fields = ('employee__username', 'description')
    actions = ['mark_as_in_progress', 'mark_as_resolved']

    @admin.action(description="Mark selected complaints as In Progress")
    def mark_as_in_progress(self, request, queryset):
        queryset.update(status='In Progress')

    @admin.action(description="Mark selected complaints as Resolved")
    def mark_as_resolved(self, request, queryset):
        queryset.update(status='Resolved')

@admin.register(AdminAttendance)
class AdminAttendanceAdmin(admin.ModelAdmin):
    list_display = ('admin', 'login_time', 'logout_time', 'status')
    ordering = ('-login_time',)

@admin.register(GeneralPost)
class GeneralPostAdmin(admin.ModelAdmin):
    list_display = ('employee', 'created_at', 'text_preview', 'has_image', 'has_file')
    search_fields = ('employee__username', 'text')
    list_filter = ('created_at',)
    
    def text_preview(self, obj):
        return (obj.text[:50] + '...') if obj.text else 'No Text'
    text_preview.short_description = 'Text Preview'

    def has_image(self, obj):
        return bool(obj.image)
    has_image.boolean = True
    has_image.short_description = 'Image?'

    def has_file(self, obj):
        return bool(obj.file)
    has_file.boolean = True
    has_file.short_description = 'File?'

@admin.register(GeneralPostLike)
class GeneralPostLikeAdmin(admin.ModelAdmin):
    list_display = ('post', 'employee')
    search_fields = ('employee__username', 'post__text')

@admin.register(GeneralPostComment)
class GeneralPostCommentAdmin(admin.ModelAdmin):
    list_display = ('post', 'employee', 'text', 'created_at')
    search_fields = ('employee__username', 'text', 'post__text')
    list_filter = ('created_at',)

admin.site.register(Message)
admin.site.register(GovernmentHoliday)
admin.site.register(ProjectName)
admin.site.register(ProjectMessage)
