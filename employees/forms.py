from django import forms
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from .models import *
from django.core.exceptions import ValidationError
import re
from django.contrib.auth.password_validation import validate_password

class EmployeeLoginForm(AuthenticationForm):
    username = forms.CharField(label="Employee ID")
    password = forms.CharField(widget=forms.PasswordInput(attrs={'class': 'form-control'}))

LEAVE_CATEGORY_CHOICES = [
    ('Casual', 'Casual'),
    ('Sick', 'Sick'),
]

class LeaveRequestForm(forms.ModelForm):
    class Meta:
        model = LeaveRequest
        fields = [
            'leave_type', 'leave_category', 'start_date', 'end_date',
            'permission_start_time', 'permission_end_time', 'reason'
        ]
        widgets = {
            'leave_type': forms.Select(attrs={'class': 'form-control'}),
            'leave_category': forms.Select(attrs={'class': 'form-control'}),
            'start_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'end_date': forms.DateInput(attrs={'type': 'date', 'class': 'form-control'}),
            'permission_start_time': forms.TimeInput(attrs={'type': 'time', 'class': 'form-control'}),
            'permission_end_time': forms.TimeInput(attrs={'type': 'time', 'class': 'form-control'}),
            'reason': forms.Textarea(attrs={'rows': 3, 'class': 'form-control'}),
        }

    def __init__(self, *args, **kwargs):
        self.employee = kwargs.pop('employee', None)
        super().__init__(*args, **kwargs)

    def clean(self):
        cleaned_data = super().clean()
        start_date = cleaned_data.get('start_date')
        end_date = cleaned_data.get('end_date') or start_date
        leave_type = cleaned_data.get('leave_type')
        leave_category = cleaned_data.get('leave_category')

        # Add field errors for specific fields
        if self.employee and start_date:
            existing = LeaveRequest.objects.filter(employee=self.employee)

            if leave_type == 'Full-Day':
                overlap = existing.filter(
                    start_date__lte=end_date, 
                    end_date__gte=start_date, 
                    status__in=['Pending', 'Approved']
                )
            else:  # Short-Permission
                overlap = existing.filter(
                    start_date__lte=start_date, 
                    end_date__gte=start_date, 
                    status__in=['Pending', 'Approved']
                )

            if self.instance.pk:
                overlap = overlap.exclude(pk=self.instance.pk)

            if overlap.exists():
                self.add_error('start_date', "You already have a leave or permission for this date.")

        # Check leave balance
        if leave_type == 'Full-Day':
            if leave_category == 'Casual' and self.employee.casual_leave_balance <= 0:
                self.add_error('leave_category', 'You have no casual leave left.')
            if leave_category == 'Sick' and self.employee.sick_leave_balance <= 0:
                self.add_error('leave_category', 'You have no sick leave left.')

        return cleaned_data

GENDER_CHOICES = [
    ('', 'Select Gender'),  # Empty default
    ('Male', 'Male'),
    ('Female', 'Female'),
    ('Other', 'Other'),
]

MARITAL_STATUS_CHOICES = [
    ('', 'Select Status'),
    ('Single', 'Single'),
    ('Married', 'Married'),
    ('Divorced', 'Divorced'),

]

RELATION_CHOICES = [
    ('', 'Select Relation'),
    ('Father', 'Father'),
    ('Mother', 'Mother'),
    ('Brother', 'Brother'),
    ('Sister', 'Sister'),
    ('Husband', 'Husband'),
    ('Wife', 'Wife'),
    ('Other', 'Other'),
]

# Define choices (make sure these are defined in your forms.py or imported from models)
GENDER_CHOICES = [
    ('', 'Select Gender'),
    ('Male', 'Male'),
    ('Female', 'Female'),
    ('Other', 'Other'),
]

MARITAL_STATUS_CHOICES = [
    ('', 'Select Marital Status'),
    ('Single', 'Single'),
    ('Married', 'Married'),
    ('Divorced', 'Divorced'),
    ('Widowed', 'Widowed'),
]

class EmployeeForm(UserCreationForm):
    # Add any additional field customizations if needed
    phone = forms.CharField(
        max_length=15,
        widget=forms.TextInput(attrs={'class': 'form-control'})
    )
    
    emergency_contact = forms.CharField(
        max_length=15,
        widget=forms.TextInput(attrs={'class': 'form-control'})
    )
    
    bank_account_no = forms.CharField(
        widget=forms.NumberInput(attrs={'class': 'form-control'}),
        max_length=20
    )

    gender = forms.ChoiceField(
        choices=GENDER_CHOICES,
        widget=forms.Select(attrs={'class': 'form-select'}),
        required=True
    )
    
    marital_status = forms.ChoiceField(
        choices=MARITAL_STATUS_CHOICES,
        widget=forms.Select(attrs={'class': 'form-select'}),
        required=True
    )
    
    date_of_birth = forms.DateField(
        widget=forms.DateInput(
            attrs={
                'class': 'form-control',
                'type': 'date',
                'placeholder': 'YYYY-MM-DD'
            },
            format='%Y-%m-%d'
        ),
        input_formats=['%Y-%m-%d'], 
        required=True
    )
    
    date_of_joining = forms.DateField(
        widget=forms.DateInput(attrs={
            'class': 'form-control',
            'type': 'date',
            'placeholder': 'YYYY-MM-DD'
        }),
        required=True
    )

    emergency_relation = forms.ChoiceField(
        choices=[
            ('', 'Select Relation'),
            ('Father', 'Father'),
            ('Mother', 'Mother'),
            ('Brother', 'Brother'),
            ('Guardian','Guardian'),
            ('Sister', 'Sister'),
            ('Husband', 'Husband'),
            ('Wife', 'Wife'),
            ('Other', 'Other'),
        ],
        widget=forms.Select(attrs={'class': 'form-select'}),
        required=True
    )

    emergency_relation_other = forms.CharField(
        required=False,
        widget=forms.TextInput(attrs={
            'placeholder': 'If Other, please specify',
            'class': 'form-control'
        })
    )
    
    employee_id = forms.CharField(
        widget=forms.TextInput(attrs={'class': 'form-control', 'readonly': 'readonly'}),
        required=False
    )

    employee_salary = forms.DecimalField(
        widget=forms.NumberInput(attrs={'class': 'form-control'}),
        required=True
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.is_existing_instance = self.instance and self.instance.pk

        if self.is_existing_instance:
            self.fields['password1'].required = False
            self.fields['password2'].required = False
            
            self.fields['password1'].validators = []
            self.fields['password2'].validators = []
        else:
            self.fields['password1'].required = True
            self.fields['password2'].required = True
        
        placeholder = 'Enter new password (optional)' if self.is_existing_instance else 'Enter password'
        confirm_placeholder = 'Confirm new password (optional)' if self.is_existing_instance else 'Confirm password'
        
        self.fields['password1'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': placeholder
        })
        self.fields['password2'].widget.attrs.update({
            'class': 'form-control', 
            'placeholder': confirm_placeholder
        })
        
        if self.is_existing_instance:
            self.fields['password1'].help_text = "Leave both password fields blank to keep current password"
        
        if self.is_existing_instance and self.instance.date_of_birth:
            self.fields['date_of_birth'].initial = self.instance.date_of_birth.strftime('%Y-%m-%d')
        
        self.fields['first_name'].required = True
        self.fields['last_name'].required = True
        self.fields['email'].required = True

    class Meta:
        model = Employee
        fields = [
            'username', 'password1', 'password2', 'employee_id', 'email', 
            'first_name', 'last_name', 'phone', 'emergency_contact',
            'designation', 'grade', 'nickname',
            'date_of_joining', 'date_of_birth', 'address', 'pan_no', 'aadhaar_no', 
            'bank_account_no', 'profile_picture','employee_salary',
            
            # Newly added fields
            'gender', 'father_name', 'marital_status', 'personal_email',
            'current_address', 'permanent_address', 'ug_degree', 'pg_degree',
            'driving_license', 'blood_group', 'emergency_contact_name',
            'emergency_relation', 'bank_name', 'bank_branch', 'bank_ifsc',
            'pan_document', 'aadhaar_document', 'additional_document'
        ]

        widgets = {
            'username': forms.TextInput(attrs={'class': 'form-control'}),
            'email': forms.EmailInput(attrs={'class': 'form-control'}),
            'first_name': forms.TextInput(attrs={'class': 'form-control'}),
            'last_name': forms.TextInput(attrs={'class': 'form-control'}),
            'nickname': forms.TextInput(attrs={'class': 'form-control'}),
            'address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'current_address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'permanent_address': forms.Textarea(attrs={'class': 'form-control', 'rows': 3}),
            'pan_no': forms.TextInput(attrs={'class': 'form-control'}),
            'aadhaar_no': forms.NumberInput(attrs={'class': 'form-control'}),
            'father_name': forms.TextInput(attrs={'class': 'form-control'}),
            'personal_email': forms.EmailInput(attrs={'class': 'form-control'}),
            'ug_degree': forms.TextInput(attrs={'class': 'form-control'}),
            'pg_degree': forms.TextInput(attrs={'class': 'form-control'}),
            'driving_license': forms.TextInput(attrs={'class': 'form-control'}),
            'blood_group': forms.TextInput(attrs={'class': 'form-control'}),
            'emergency_contact_name': forms.TextInput(attrs={'class': 'form-control'}),
            'bank_name': forms.TextInput(attrs={'class': 'form-control'}),
            'bank_branch': forms.TextInput(attrs={'class': 'form-control'}),
            'bank_ifsc': forms.TextInput(attrs={'class': 'form-control'}),
            'profile_picture': forms.FileInput(attrs={'class': 'form-control'}),
            'pan_document': forms.FileInput(attrs={'class': 'form-control'}),
            'aadhaar_document': forms.FileInput(attrs={'class': 'form-control'}),
            'additional_document': forms.FileInput(attrs={'class': 'form-control'}),
        }

    def clean_password2(self):
        password1 = self.cleaned_data.get("password1")
        password2 = self.cleaned_data.get("password2")
        
        if self.is_existing_instance and not password1 and not password2:
            return password2
        
        if password1 and not password2:
            raise ValidationError("Please confirm your password.")
        if password2 and not password1:
            raise ValidationError("Please enter your password.")
        
        if password1 and password2 and password1 != password2:
            raise ValidationError("The two password fields didn't match.")
        
        if not self.is_existing_instance and password1:
            try:
                validate_password(password1, self.instance)
            except ValidationError as error:
                raise ValidationError(error.messages)
        
        if self.is_existing_instance and password1:
            try:
                validate_password(password1, self.instance)
            except ValidationError as error:
                raise ValidationError(error.messages)
        
        return password2

    def clean(self):
        cleaned_data = super().clean()
        
        if self.is_existing_instance:
            if 'password2' in self.errors:
                password1 = cleaned_data.get('password1')
                password2 = cleaned_data.get('password2')
                if not password1 and not password2:
                    if 'password2' in self.errors:
                        del self.errors['password2']
        
        phone = cleaned_data.get('phone')
        emergency_contact = cleaned_data.get('emergency_contact')

        if phone and emergency_contact and phone == emergency_contact:
            self.add_error(
                'emergency_contact',
                "Emergency contact cannot be the same as phone number."
            )

        relation = cleaned_data.get('emergency_relation')
        relation_other = cleaned_data.get('emergency_relation_other')

        if relation == 'Other':
            if not relation_other:
                raise ValidationError('Please specify the relation type when selecting "Other".')
            cleaned_data['emergency_relation'] = relation_other

        return cleaned_data

    def _post_clean(self):
        if self.is_existing_instance:
            return forms.ModelForm._post_clean(self)
        else:
            return super()._post_clean()

    def save(self, commit=True):
        employee = forms.ModelForm.save(self, commit=False)
        password = self.cleaned_data.get("password1")
        
        if password:
            employee.set_password(password)
        elif not self.is_existing_instance:
            employee.set_unusable_password()
        
        if commit:
            employee.save()
            if hasattr(self, 'save_m2m'):
                self.save_m2m()
        
        return employee

    def clean_username(self):
        username = self.cleaned_data.get('username')
        if not username:
            raise forms.ValidationError("Username is required.")
            
        if not re.match(r'^[a-zA-Z0-9@.+-_]+$', username):
            raise forms.ValidationError("Username can only contain letters, numbers and @/./+/-/_ characters.")
        
        if Employee.objects.filter(username=username).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("Username already exists.")
        
        return username
    
    def clean_email(self):
        email = self.cleaned_data.get('email')
        if not email:
            raise forms.ValidationError("Email is required.")
            
        email_regex = r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$"

        if not re.match(email_regex, email):
            raise forms.ValidationError("Invalid email format.")
        
        # TLD check
        try:
            domain_parts = email.split('@')[1].split('.')
            tld = domain_parts[-1]
            if len(tld) < 2 or len(tld) > 6:
                raise forms.ValidationError("Email domain must have valid TLD (2-6 letters).")
        except IndexError:
            raise forms.ValidationError("Invalid email format.")
        
        # Check email already exists
        if Employee.objects.filter(email=email).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("Email already exists.")
        
        return email

    def clean_personal_email(self):
        personal_email = self.cleaned_data.get('personal_email')
        if not personal_email:
            return personal_email
            
        personal_email_regex = r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$"

        if not re.match(personal_email_regex, personal_email):
            raise forms.ValidationError("Invalid email format.")
        
        # TLD check
        try:
            domain_part = personal_email.split('@')[1].split('.')
            tld = domain_part[-1]
            if len(tld) < 2 or len(tld) > 6:
                raise forms.ValidationError("Email domain must have valid TLD (2-6 letters).")
        except IndexError:
            raise forms.ValidationError("Invalid email format.")
        
        # check email already exists
        if personal_email and Employee.objects.filter(personal_email=personal_email).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("Personal email already exists.")
        
        return personal_email

    def clean_pan_no(self):
        pan_no = self.cleaned_data.get('pan_no')
        if pan_no:
            if not re.match(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$', pan_no):
                raise forms.ValidationError("PAN must be in the format AAAAA9999A")
            if Employee.objects.filter(pan_no=pan_no).exclude(pk=self.instance.pk).exists():
                raise forms.ValidationError("PAN number already exists.")
        return pan_no

    def clean_aadhaar_no(self):
        aadhaar_no = self.cleaned_data.get('aadhaar_no')
        if aadhaar_no:
            if not re.match(r'^\d{12}$', aadhaar_no):
                raise forms.ValidationError("Aadhaar must be 12 digits")
            if Employee.objects.filter(aadhaar_no=aadhaar_no).exclude(pk=self.instance.pk).exists():
                raise forms.ValidationError("Aadhaar number already exists.")
        return aadhaar_no

    def clean_bank_account_no(self):
        bank_account_no = self.cleaned_data.get('bank_account_no')
        if bank_account_no and Employee.objects.filter(bank_account_no=bank_account_no).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("Bank account number already exists.")
        return bank_account_no
    
    def clean_bank_ifsc(self):
        bank_ifsc = self.cleaned_data.get('bank_ifsc')
        if bank_ifsc and Employee.objects.filter(bank_ifsc=bank_ifsc).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("IFSC already exists.")
        return bank_ifsc

    def clean_driving_license(self):
        driving_license = self.cleaned_data.get('driving_license')
        if driving_license and Employee.objects.filter(driving_license=driving_license).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("Driving license already exists.")
        return driving_license

    def clean_pan_document(self):
        pan_doc = self.cleaned_data.get('pan_document')
        if pan_doc:
            if pan_doc.size > 1024*1024:  # 1MB
                raise forms.ValidationError("PAN document must be less than 1MB")
            if not pan_doc.name.lower().endswith(('.pdf', '.jpg', '.jpeg', '.png')):
                raise forms.ValidationError("Only PDF, JPEG, and PNG files are allowed")
        return pan_doc
    
    def clean_aadhaar_document(self):
        aadhaar_doc = self.cleaned_data.get('aadhaar_document')
        if aadhaar_doc:
            if aadhaar_doc.size > 1024*1024:  # 1MB
                raise forms.ValidationError("Aadhaar document must be less than 1MB")
            if not aadhaar_doc.name.lower().endswith(('.pdf', '.jpg', '.jpeg', '.png')):
                raise forms.ValidationError("Only PDF, JPEG, and PNG files are allowed")
        return aadhaar_doc
    
    def clean_additional_document(self):
        additional_doc = self.cleaned_data.get('additional_document')
        if additional_doc:
            if additional_doc.size > 1024*1024:  # 1MB
                raise forms.ValidationError("Additional document must be less than 1MB")
            if not additional_doc.name.lower().endswith(('.pdf', '.jpg', '.jpeg', '.png')):
                raise forms.ValidationError("Only PDF, JPEG, and PNG files are allowed")
        return additional_doc
    
    # Phone number validation
    def clean_phone(self):
        phone = self.cleaned_data.get('phone')
        if not phone:
            raise forms.ValidationError("Phone number is required.")
            
        phone = re.sub(r'[^\d+]', '', phone)
        
        if not re.match(r"^[6-9]\d{9}$", phone):
            raise forms.ValidationError("Phone number must be 10 digits and start with 6,7,8,9.")
        
        return phone
    
    def clean_emergency_contact(self):
        contact = self.cleaned_data.get('emergency_contact')
        if not contact:
            raise forms.ValidationError("Emergency contact is required.")
            
        contact = re.sub(r'[^\d+]', '', contact)
        
        if not re.match(r'^[6-9]\d{9}$', contact):
            raise forms.ValidationError("Emergency contact must be 10 digits and start with 6,7,8,9.")
        
        return contact

    def clean_blood_group(self):
        blood_group = self.cleaned_data.get('blood_group')
        if blood_group:
            blood_group = blood_group.strip().upper()
            
            if len(blood_group) > 3:
                raise forms.ValidationError("Blood group cannot exceed 3 characters.")
            
            if not re.match(r'^(A|B|AB|O|A1)[+-]$', blood_group):
                raise forms.ValidationError("Please enter a valid blood group (e.g., A+, B-, AB+, O-).")
        
        return blood_group
    
class ComplaintForm(forms.ModelForm):
    class Meta:
        model = Complaint
        fields = ['category', 'priority', 'description', 'file', 'anonymous']
        widgets = {
            'description': forms.Textarea(attrs={'rows': 4, 'placeholder': 'Enter your complaint details...'}),
        }

class GeneralPostForm(forms.ModelForm):
    class Meta:
        model = GeneralPost
        fields = ['text', 'image', 'file']

class GeneralPostCommentForm(forms.ModelForm):
    class Meta:
        model = GeneralPostComment
        fields = ['text']
        widgets = {
            'text': forms.Textarea(attrs={
                'placeholder': 'Add a comment...', 
                'class': 'form-control',
                'rows': 1,
            }),
        }

class HolidayUploadForm(forms.Form):
    file = forms.FileField(
        label='Upload File',
        help_text='Only .xls, .xlsx or .csv files are allowed'
    )

    def clean_file(self):
        file = self.cleaned_data.get('file')
        if file:
            if file and not file.name.endswith(('.xlsx', '.xls', '.csv')):
                raise forms.ValidationError("Invalid file type. Only .xls, .xlsx or .csv files are allowed")
        return file
    
class TraineeForm(EmployeeForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['designation'].initial = 'Trainee'
        self.fields['grade'].required = False
        
    class Meta(EmployeeForm.Meta):
        pass
    
class InternForm(EmployeeForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['designation'].initial = 'Internship'
        
        bank_fields = ['bank_account_no', 'bank_name', 'bank_branch', 'bank_ifsc']
        for field in bank_fields:
            if field in self.fields:
                del self.fields[field]
        
        optional_fields = [
            'employee_salary', 'grade', 'pan_no', 'driving_license', 
            'pan_document', 'additional_document'
        ]
        for field in optional_fields:
            if field in self.fields:
                self.fields[field].required = False
        
    def clean_bank_account_no(self):
        return None
    
    def clean_bank_name(self):
        return None
    
    def clean_bank_branch(self):
        return None
    
    def clean_bank_ifsc(self):
        return None
        
    class Meta(EmployeeForm.Meta):
        fields = [
            field for field in EmployeeForm.Meta.fields 
            if field not in [
                'bank_account_no', 'bank_name', 'bank_branch', 'bank_ifsc', 
                'employee_salary'
            ]
        ]

