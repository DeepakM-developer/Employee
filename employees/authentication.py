from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model

class EmployeeIDBackend(ModelBackend):
    """
    Custom authentication backend that allows login with employee_id instead of username.
    """
    def authenticate(self, request, username=None, password=None, **kwargs):
        User = get_user_model()  
        try:
            user = User.objects.get(employee_id=username)  
            if user.check_password(password):  
                return user
        except User.DoesNotExist:
            return None  
