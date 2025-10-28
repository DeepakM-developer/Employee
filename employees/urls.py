from django.urls import path, re_path
from .views import *
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from django.views.decorators.cache import never_cache

urlpatterns = [
    path('', employee_login, name='login'),
    path('admin-login/', admin_login, name='admin_login'),
    path("profile/<uuid:uuid>/", profile, name="profile"),
    path("view-profile/<uuid:uuid>/", profile_view, name="view_profile"),
    path('logout/', employee_logout, name='logout'),
    # path("forgot-password/", forgot_password, name="forgot_password"),
    path('search/', employee_search, name='employee_search'),
    path('employee/<uuid:uuid>/', view_employee_profile, name='view_employee_profile'),
    path("search_employee/", search_employee, name="search_employee"),
    path('dashboard/', admin_dashboard, name='admin_dashboard'),
    # path('add-employee/', add_employee, name='add_employee'),
    path('edit-employee/<uuid:uuid>/', edit_employee, name='edit_employee'),
    path('delete-employee/<uuid:uuid>/', delete_employee, name='delete_employee'),
    path('search-employees/', search_employees, name='search_employees'),
    # path('get-notifications/', get_notifications, name='get_notifications'),
    path('get_employee_details/<uuid:uuid>/', get_employee_details, name='get_employee_details'),
    path('leave-requests/', leave_requests, name='leave_requests'),
    path('approve-leave/<int:leave_id>/', approve_leave_request, name='approve_leave'),
    path('reject-leave/<int:leave_id>/', reject_leave_request, name='reject_leave'),
    path('raise-complaint/', raise_complaint, name='raise_complaint'),
    path('update-complaint-status/<int:complaint_id>/', update_complaint_status, name='update_complaint_status'),
    path('get-complaints/', get_complaints, name='get_complaints'),
    path('post/<int:post_id>/like/', like_post, name='like_post'),
    path('profile/<uuid:uuid>/generate-payslip/', generate_payslip, name='generate_payslip'),
    path('fetch_notifications/', fetch_notifications, name='fetch_notifications'),
    path('activate-employee/<uuid:uuid>/', activate_employee, name='activate_employee'),
    path('check-employee-id/', check_employee_id, name='check_employee_id'),
    path('check-pan/', check_pan, name='check_pan'),
    path('check-aadhaar/', check_aadhaar, name='check_aadhaar'),
    path('check-email/', check_email, name='check_email'),
    path('check-personal-email/', check_personal_email, name='check_personal_email'),
    path('check-driving-license/', check_driving_license, name='check_driving_license'),
    path('check-bank-account/', check_bank_account, name='check_bank_account'),
    path('mark-notification-read/<int:notification_id>/', mark_notification_read, name='mark_notification_read'),
    path('admins-logout/', admin_logout, name='admin_logout'),

    # Admin Employee Filter
    path('dashboard/filter_employee/', filter_employee, name='filter_employee'),
    # Upload Holiday
    path('dashboard/upload_holiday/', upload_holiday, name='upload_holiday'),
    # Get Holiday
    path('dashboard/get_uploaded_holidays/', get_uploaded_holiday, name='get_uploaded_holidays'),
    # Show data when Date Click
    path('dashboard/<uuid:uuid>/<str:dateStr>/', profile, name='dateClick'),
    # Create Group
    path('group/create/', create_group, name='create_group'),
    # Group Chat
    path('group/', group_chat_home, name='group_chat'),
    path('group/<int:group_id>/', group_chat_messages, name='group_chat_with'),
    path('group/mark_read/<int:group_id>/', mark_group_messages_read, name='mark_group_messages_read'),
    path('group/unread_counts/', group_unread_counts, name='group_unread_counts'),

    # One to one chat
    path('chat/', chat_home, name="chat"),
    path('chat/<uuid:employee_uuid>/', chat_home, name="chat_with_employee"),
    path('chat/mark_read/<uuid:employee_uuid>/', mark_messages_read, name='mark_messages_read'),
    path('chat/unread_counts/', get_unread_counts, name='get_unread_counts'),

    # Notification
    path('notification/', notification, name='notification'),

    # Video Chat
    path('chat/new_meeting/', videocall, name='new_meeting'),
    # Video Chat Join
    path('chat/join/', videocalljoin, name='join'),
    # Auto Generate Employee ID
    path('generate_employee_id/', generate_employee_id, name='generate_employee_id'),

    # Leave request count
    path('api/leave-requests/count/', get_pending_leave_count, name='pending_leave_count'),

    # Forms
    path('add-employee/', add_employee, name='add_employee'),
    path('add-trainee/', add_trainee, name='add_trainee'),
    path('add-intern/', add_intern, name='add_intern'),

    # Testing
    path('project/', project_home, name='project_home'),
    path('project_messages/<int:project_id>/', project_message, name='project_messages'),
    path('update_project_message/<int:project_id>/', update_project_message, name='update_project_message'),
    path('create_project_message/<int:project_id>/', create_project_message, name='create_project_message'),
    path('create_project/', create_project, name='create_project'),

    # Check already exists
    path('check_banck_ifsc/', check_banck_ifsc, name='check_banck_ifsc'),
    path('check_phone/', check_phone, name='check_phone'),
    path('check_emergency_contact/', check_emergency_contact, name='check_emergency_contact'),

    # General Post Messages
    path('general_post_data/', general_post_data, name='general_post_data'),
    path('like_post/', like_post, name='like_post'),
    path('add_comment/', add_comment, name='add_comment'),

    # Employee Main Dashboard
    path('main_employee_dashboard/', main_employee_dashboard, name='main_employee_dashboard'),

    # Add Holiday using Modal
    path('add-government-holiday/', add_government_holiday, name='add_government_holiday'),


]+ static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)


