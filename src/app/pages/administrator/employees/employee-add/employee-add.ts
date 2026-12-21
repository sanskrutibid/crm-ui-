import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { EmployeesService } from '../employees.service';
import { RoleServiceTs } from '../../../control-panel/services/role.service';
import { AddressLookupService } from '../address-lookup.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-employee-add',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './employee-add.html',
  styleUrl: './employee-add.css'
})
export class EmployeeAdd implements OnInit, OnDestroy {
  @Output() employeeAdded = new EventEmitter<void>();

  employeeForm!: FormGroup;

  previewImage: string = 'assets/images/user.png';

  // ==========================
  // [NEW] Location / Address state
  // ==========================
  // Area dropdown options (filled automatically after a 6 digit PIN is typed)
  areaList: string[] = [];
  // "Other" selected in the Area dropdown -> show a box to add a new area
  isOtherArea = false;
  newAreaName = '';
  savingArea = false;
  pinLoading = false;
  pinMessage = '';
  permPinLoading = false;
  permPinMessage = '';
  private subs = new Subscription();

  workLocations = ['On Job', 'Off Job'];

  // ==========================
  // Dropdown Data
  // ==========================

  departments = [
    'HR',
    'IT',
    'Sales',
    'Marketing',
    'Accounts',
    'Support'
  ];

  designations: string[] = [];

  managers = [
    'Rahul Sharma',
    'Priya Patel',
    'Amit Singh'
  ];

  employmentTypes = [
    'Permanent',
    'Contract',
    'Intern',
    'Consultant'
  ];

  shifts = [
    'General',
    'Morning',
    'Evening',
    'Night'
  ];

  constructor(
    private fb: FormBuilder,
    private readonly employeesService: EmployeesService,
    private readonly roleService: RoleServiceTs,
    private readonly addressLookup: AddressLookupService,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.roleService.roles$.subscribe(res => {
      this.designations = res.map(r => r.roleName);
    });

    this.roleService.fetchRoles().subscribe({
      error: (err) => console.error('Error fetching roles for designations dropdown:', err)
    });

    this.employeeForm = this.fb.group({
      // Personal
      employeeId: [''],
      firstName: ['', Validators.required],
      middleName: [''],
      lastName: ['', Validators.required],
      gender: ['Male'],
      dob: [''],
      bloodGroup: [''],
      maritalStatus: ['Single'],
      nationality: ['Indian'],

      // Contact
      mobile: ['', [Validators.required]],
      alternateMobile: [''],
      personalEmail: ['', [Validators.required, Validators.email]],
      officialEmail: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(4)]],
      confirmPassword: ['', Validators.required],
      // ---- [NEW] Location (current address) ----
      pincode: ['', [Validators.pattern(/^\d{6}$/)]],
      state: [''],
      city: [''],
      addressLine1: [''],
      addressLine2: [''],
      area: [''],
      landmark: [''],
      country: ['India'],
      // checked  => permanent address = same as above
      // unchecked => Permanent Address block opens
      sameAsPermanent: [true],

      // ---- [NEW] Permanent address (only used when sameAsPermanent = false) ----
      permanentPincode: ['', [Validators.pattern(/^\d{6}$/)]],
      permanentState: [''],
      permanentCity: [''],
      permanentAddressLine1: [''],
      permanentAddressLine2: [''],

      // Employment
      department: ['Sales', Validators.required],
      designation: ['Sales Agent', Validators.required],
      reportingManager: [''],
      joiningDate: [new Date().toISOString().substring(0, 10)],
      employmentType: ['Permanent'],
      workLocation: ['On Job', Validators.required],
      shift: ['General'],
      salary: [''],
      salaryType: ['Monthly'],

      // Bank
      accountHolderName: [''],
      bankName: [''],
      branchName: [''],
      accountNumber: [''],
      confirmAccountNumber: [''],
      ifscCode: [''],
      micrCode: [''],
      upiId: [''],
      salaryAccount: ['Yes'],

      // Documents (Optional)
      aadhaarNumber: [''],
      panNumber: [''],
      passportNumber: [''],
      aadhaarCard: [''],
      panCard: [''],
      appointmentLetter: [''],

      // Emergency (Optional)
      emergencyPerson: [''],
      relationship: [''],
      emergencyMobile: [''],
      emergencyAddress: ['']
    },
    {
      validators: [this.accountNumberValidator(), this.passwordMatchValidator()]
    });

    this.setupEmployeeIdGeneration();
    this.setupPinAutoFill();

    // [NEW] browsers may auto-fill the logged-in owner's email/password into this form -> clear them
    setTimeout(() => {
      this.employeeForm.patchValue({
        officialEmail: '', personalEmail: '', password: '', confirmPassword: ''
      });
      this.employeeForm.markAsPristine();
    }, 300);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // =====================================================================
  // [NEW] PIN CODE  ->  STATE + CITY + AREA LIST (automatic)
  // Same behaviour for the Location block and for the Permanent block.
  // =====================================================================
  private setupPinAutoFill(): void {
    // current address
    this.subs.add(
      this.employeeForm.get('pincode')!.valueChanges.subscribe((val: string) => {
        const pin = String(val || '').replace(/\D/g, '').slice(0, 6);
        if (pin !== val) {
          this.employeeForm.get('pincode')!.setValue(pin, { emitEvent: false });
        }
        if (pin.length === 6) {
          this.lookupCurrentPin(pin);
        } else {
          this.areaList = [];
          this.isOtherArea = false;
          this.pinMessage = '';
        }
      })
    );

    // permanent address
    this.subs.add(
      this.employeeForm.get('permanentPincode')!.valueChanges.subscribe((val: string) => {
        const pin = String(val || '').replace(/\D/g, '').slice(0, 6);
        if (pin !== val) {
          this.employeeForm.get('permanentPincode')!.setValue(pin, { emitEvent: false });
        }
        if (pin.length === 6) {
          this.lookupPermanentPin(pin);
        } else {
          this.permPinMessage = '';
        }
      })
    );
  }

  private lookupCurrentPin(pin: string): void {
    this.pinLoading = true;
    this.pinMessage = '';
    this.addressLookup.lookupPin(pin).subscribe({
      next: (res) => {
        this.pinLoading = false;
        if (!res || (!res.state && !res.city && !(res.areas || []).length)) {
          this.pinMessage = 'PIN code not found. Please enter State, City and Area manually.';
          this.areaList = [];
          return;
        }
        this.areaList = res.areas || [];
        this.isOtherArea = false;
        this.employeeForm.patchValue({
          state: res.state || '',
          city: res.city || '',
          area: this.areaList.length === 1 ? this.areaList[0] : ''
        });
      },
      error: () => {
        this.pinLoading = false;
        this.pinMessage = 'Could not fetch PIN details. Please enter State and City manually.';
      }
    });
  }

  private lookupPermanentPin(pin: string): void {
    this.permPinLoading = true;
    this.permPinMessage = '';
    this.addressLookup.lookupPin(pin).subscribe({
      next: (res) => {
        this.permPinLoading = false;
        if (!res || (!res.state && !res.city)) {
          this.permPinMessage = 'PIN code not found. Please enter State and City manually.';
          return;
        }
        this.employeeForm.patchValue({
          permanentState: res.state || '',
          permanentCity: res.city || ''
        });
      },
      error: () => {
        this.permPinLoading = false;
        this.permPinMessage = 'Could not fetch PIN details. Please enter State and City manually.';
      }
    });
  }

  // =====================================================================
  // [NEW] AREA dropdown + "Other" (new area is saved permanently)
  // =====================================================================
  onAreaChange(event: any): void {
    const value = event.target.value;
    if (value === '__other__') {
      this.isOtherArea = true;
      this.newAreaName = '';
      this.employeeForm.patchValue({ area: '' });
    } else {
      this.isOtherArea = false;
      this.employeeForm.patchValue({ area: value });
    }
  }

  cancelOtherArea(): void {
    this.isOtherArea = false;
    this.newAreaName = '';
    this.employeeForm.patchValue({ area: '' });
  }

  /** Saves the typed area to the database so it appears in the dropdown for everyone, forever. */
  saveCustomArea(done?: () => void): void {
    const area = (this.newAreaName || '').trim();
    const pin = this.employeeForm.get('pincode')?.value;
    if (!area) {
      alert('Please type the area name.');
      return;
    }
    if (!pin || String(pin).length !== 6) {
      alert('Please enter a valid 6 digit PIN code first.');
      return;
    }
    this.savingArea = true;
    this.addressLookup.saveArea({
      pincode: pin,
      area,
      city: this.employeeForm.get('city')?.value,
      state: this.employeeForm.get('state')?.value
    }).subscribe({
      next: (res: any) => {
        this.savingArea = false;
        const saved = (res && res.data ? res.data : res) || {};
        const finalName = saved.area || area;
        if (!this.areaList.some(a => a.toLowerCase() === finalName.toLowerCase())) {
          this.areaList = [...this.areaList, finalName].sort((a, b) => a.localeCompare(b));
        }
        this.employeeForm.patchValue({ area: finalName });
        this.isOtherArea = false;
        this.newAreaName = '';
        if (done) done();
      },
      error: (err) => {
        this.savingArea = false;
        console.error('Failed to save area:', err);
        alert('Failed to save area: ' + (err.error?.message || err.message));
      }
    });
  }

  private composeAddress(parts: Array<string | undefined | null>): string {
    return parts.map(p => (p || '').toString().trim()).filter(Boolean).join(', ');
  }

  setupEmployeeIdGeneration(): void {
    const fieldsToWatch = ['firstName', 'lastName', 'designation', 'dob', 'joiningDate'];
    fieldsToWatch.forEach(field => {
      this.employeeForm.get(field)?.valueChanges.subscribe(() => {
        this.updateGeneratedEmployeeId();
      });
    });
  }

  updateGeneratedEmployeeId(): void {
    const firstName = this.employeeForm.get('firstName')?.value || '';
    const lastName = this.employeeForm.get('lastName')?.value || '';
    const designation = this.employeeForm.get('designation')?.value || '';
    const dob = this.employeeForm.get('dob')?.value || '';
    const joiningDate = this.employeeForm.get('joiningDate')?.value || '';

    if (!firstName.trim() && !lastName.trim()) {
      this.employeeForm.patchValue({ employeeId: '' }, { emitEvent: false });
      return;
    }

    const fn = firstName.trim().toUpperCase();
    const ln = lastName.trim().toUpperCase();
    const des = designation.trim().toUpperCase();

    const fChar = fn ? fn.charAt(0) : 'X';
    const lChar = ln ? ln.charAt(0) : 'X';
    const dChar = des ? des.charAt(0) : 'X';

    let dobDay = '00';
    if (dob) {
      const d = new Date(dob);
      if (!isNaN(d.getTime())) {
        dobDay = String(d.getDate()).padStart(2, '0');
      }
    }

    let jdYearDigit = '0';
    if (joiningDate) {
      const d = new Date(joiningDate);
      if (!isNaN(d.getTime())) {
        jdYearDigit = String(d.getFullYear()).slice(-1);
      }
    }

    const docDay = String(new Date().getDate()).padStart(2, '0');

    const generatedId = `${fChar}${lChar}${dChar}${dobDay}${jdYearDigit}${docDay}`;
    this.employeeForm.patchValue({ employeeId: generatedId }, { emitEvent: false });
  }

  // ==========================
  // Image Upload
  // ==========================

  onImageSelected(event: any): void {

    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {

      this.previewImage = reader.result as string;

    };

    reader.readAsDataURL(file);

  }

  onFileSelected(event: any, controlName: string): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.employeeForm.patchValue({
          [controlName]: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    } else {
      this.employeeForm.patchValue({
        [controlName]: ''
      });
    }
  }

  // ==========================
  // Account Number Match
  // ==========================

  accountNumberValidator(): ValidatorFn {

    return (
      control: AbstractControl
    ): ValidationErrors | null => {

      const acc =
        control.get('accountNumber')?.value;

      const confirm =
        control.get('confirmAccountNumber')?.value;

      if (!acc || !confirm) {

        return null;

      }

      return acc === confirm
        ? null
        : { accountMismatch: true };

    };

  }

  passwordMatchValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.get('password')?.value;
      const confirmPassword = control.get('confirmPassword')?.value;
      if (!password || !confirmPassword) {
        return null;
      }
      return password === confirmPassword ? null : { passwordMismatch: true };
    };
  }

  // ==========================
  // Submit
  // ==========================

  saveEmployee(): void {
    // An area typed in the "Other" box but not saved yet -> save it first, then continue
    if (this.isOtherArea && (this.newAreaName || '').trim()) {
      this.saveCustomArea(() => this.saveEmployee());
      return;
    }
    if (this.isOtherArea) {
      alert('Please type the new Area name and click "Save Area", or choose an Area from the list.');
      return;
    }

    // [NEW] The employee must have his OWN email id - never the logged-in owner's email
    const ownerEmail = String(this.authService.currentUserValue?.email || '').toLowerCase().trim();
    const offEmail = String(this.employeeForm.get('officialEmail')?.value || '').toLowerCase().trim();
    const perEmail = String(this.employeeForm.get('personalEmail')?.value || '').toLowerCase().trim();
    if (ownerEmail && (offEmail === ownerEmail || perEmail === ownerEmail)) {
      alert('This is your own login email (' + ownerEmail + '). Please enter the employee\'s own email id and password.');
      return;
    }

    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      
      const invalidFields: string[] = [];
      const controls = this.employeeForm.controls;
      for (const name in controls) {
        if (controls[name].invalid) {
          const friendlyName = name
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase());
          invalidFields.push(friendlyName);
        }
      }
      
      alert('Please fill out all required fields correctly:\n' + invalidFields.join(', '));
      return;
    }

    const payload = { ...this.employeeForm.value };
    // Remove confirm fields since they are just for frontend validation
    delete payload.confirmAccountNumber;
    delete payload.confirmPassword;
    
    // In our frontend schema, previewImage is a base64 string, so we map it to profileImage in the backend
    payload.profileImage = this.previewImage;
    payload.status = 'Active';

    // [NEW] keep old fields filled so Employee Details / other screens still show the address
    payload.location = payload.area;
    payload.currentAddress = this.composeAddress([
      payload.addressLine1, payload.addressLine2, payload.area, payload.landmark,
      payload.city, payload.state, payload.pincode
    ]);
    if (payload.sameAsPermanent) {
      payload.permanentAddress = payload.currentAddress;
      payload.permanentPincode = '';
      payload.permanentState = '';
      payload.permanentCity = '';
      payload.permanentAddressLine1 = '';
      payload.permanentAddressLine2 = '';
    } else {
      payload.permanentAddress = this.composeAddress([
        payload.permanentAddressLine1, payload.permanentAddressLine2,
        payload.permanentCity, payload.permanentState, payload.permanentPincode
      ]);
    }

    this.employeesService.createEmployee(payload).subscribe({
      next: () => {
        alert('Employee Added Successfully');
        this.employeeAdded.emit();
      },
      error: (err) => {
        console.error('Failed to create employee:', err);
        alert('Failed to add employee: ' + (err.error?.message || err.message));
      }
    });
  }

  // ==========================
  // Reset
  // ==========================

  resetForm(): void {

    this.employeeForm.reset({
      gender: 'Male', maritalStatus: 'Single', nationality: 'Indian', country: 'India',
      sameAsPermanent: true, workLocation: 'On Job', department: 'Sales', designation: 'Sales Agent',
      employmentType: 'Permanent', shift: 'General', salaryType: 'Monthly', salaryAccount: 'Yes',
      joiningDate: new Date().toISOString().substring(0, 10)
    });
    this.areaList = [];
    this.isOtherArea = false;
    this.newAreaName = '';

    this.previewImage = 'assets/images/user.png';

  }

  // ==========================
  // Getter
  // ==========================

  get f() {

    return this.employeeForm.controls;

  }

}