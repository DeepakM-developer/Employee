from django.dispatch import receiver
from django.contrib.auth.signals import user_logged_in, user_logged_out
from .services.attendance_service import mark_login, mark_logout
from django.db.models.signals import post_save
from .models import *
from firebase_admin import messaging
from django.utils.timezone import localdate


# Signals will trigger automatically when some event occurs
# want to import the signals in the app.py under the prebuild class(in here EmployeesConfig()) like:
# def ready(self):
#   import import employees.signals

# @receiver ==> like alarm will went some event(signals) trigger, which means when the signal comes @receiver will trigger
# user_logged_in ==> trigger automatically when the user logs in (this is signal)
# user_logged_out ==> trigger automatically when the user logs out (this is signal)

@receiver(user_logged_in)
def create_attendance_login(sender, user, request, **kwargs):
    today = localdate()
    try:

        attendance = mark_login(user)
        # check if any leave is applied for today
        leave = LeaveRequest.objects.filter(employee = user, start_date__lte = today, end_date__gte = today).first()

        # check for permission
        permission = LeaveRequest.objects.filter(employee = user, start_date__lte = today, end_date__gte = today).first()

        if leave:
            attendance.leave_category = leave.leave_category
        elif permission:
            attendance.permission_start_time = permission.permission_start_time
            attendance.permission_end_time = permission.permission_end_time
        attendance.save()

        print(f"[Attendance] Login recorded for {user.employee_id} on {attendance.login_date}-{attendance.login_time}")
    except Exception as e:
        print(f"[Attendance] Error logging login for {user.employee_id}: {e}")

@receiver(user_logged_out)
def create_attendance_logout(sender, user, request, **kwargs):
    today = localdate()
    try:
        attendance = mark_logout(user)
        # check if any leave is applied for today
        leave = LeaveRequest.objects.filter(employee = user, start_date__lte = today, end_date__gte = today).first()

        # check for permission
        permission = LeaveRequest.objects.filter(employee = user, start_date__lte = today, end_date__gte = today).first()

        if leave:
            attendance.leave_category = leave.leave_category
        elif permission:
            attendance.permission_start_time = permission.permission_start_time
            attendance.permission_end_time = permission.permission_end_time
        attendance.save()
        
        if attendance:
            print(f"[Attendance] Logout recorded for {user.employee_id} on {attendance.login_date}-{attendance.logout_time}")
        else:
            print(f"[Attendance] No attendance found to logout for {user.employee_id}")
    except Exception as e:
        print(f"[Attendance] Error logging logout for {user.employee_id}: {e}")

# Send notification for group message
@receiver(post_save, sender=GroupMessage)
def send_group_push_notification(sender, instance, created, **kwargs):
    if not created: # this for new message if there is no new messages then notification will not show
        return

    group = instance.group
    sender_emp = instance.sender  # Employee instance

    for member in group.members.exclude(id=sender_emp.id):
        if member.fcm_token:
            try:
                employee_uuid = str(sender_emp.uuid)
                chat_url = f'/profile/{member.uuid}'
                message = messaging.Message(
                    data={
                        "title": f"New message in {group.name}",
                        "body": instance.text,
                        "sender_name": sender_emp.nickname if sender_emp.nickname else sender_emp.username,
                        "sender_photo": sender_emp.profile_picture.url if sender_emp.profile_picture else "",
                        "group_id": str(group.id),
                        "url": chat_url,
                        "employee_uuid": employee_uuid,
                    },
                    token=member.fcm_token,
                )
                response = messaging.send(message)
                print(f"Notification sent to {member.employee_id}: {response}")
            except Exception as e:
                print(f"Error sending FCM to {member.employee_id}: {e}")

@receiver(post_save, sender=Message)
def send_chat_push_notification(sender, instance, created, **kwargs):
    if not created:  # only trigger for new messages
        return

    sender_emp = instance.sender
    receiver_emp = instance.receiver

    if receiver_emp.fcm_token:  # check if receiver has a token
        try:
            employee_uuid = str(sender_emp.uuid)
            chat_url = f'/profile/{receiver_emp.uuid}'
            message = messaging.Message(
                data={
                    "title": f"New message from {sender_emp.nickname if sender_emp.nickname else sender_emp.username}",
                    "body": instance.content[:100],  # send preview
                    "sender_name": sender_emp.nickname if sender_emp.nickname else sender_emp.username,
                    "sender_photo": sender_emp.profile_picture.url if sender_emp.profile_picture else "",
                    "message_id": str(instance.uuid),
                    "timestamp": str(instance.timestamp),
                    "url": chat_url,
                    'employee_uuid': employee_uuid,
                },
                token=receiver_emp.fcm_token,
            )
            response = messaging.send(message)
            print(f"Notification sent to {receiver_emp.employee_id}-{receiver_emp.nickname if receiver_emp.nickname else receiver_emp.username}: {response}")
        except Exception as e:
            print(f"Error sending FCM to {receiver_emp.employee_id}-{receiver_emp.nickname if receiver_emp.nickname else receiver_emp.username}: {e}")

@receiver(user_logged_in)
def set_user_online(sender, user, request, **kwargs):
    try:
        employee = Employee.objects.get(uuid = user.uuid)
        employee.is_online = True
        employee.save()
        print(f"[Online Status] {user.employee_id} {user.username} is now Online.")
    except Exception as e:
        print(f"[Online Status] Error status marking for {user.employee_id} {user.username}: {e}")

@receiver(user_logged_out)
def set_user_offline(sender, user, request, **kwargs):
    try:
        employee = Employee.objects.get(uuid = user.uuid)
        employee.is_online = False
        employee.save()
        print(f"[Online Status] {user.employee_id} {user.username} is now Offline.")
    except Exception as e:
        print(f"[Online Status] Error status marking for {user.employee_id} {user.username}: {e}")
