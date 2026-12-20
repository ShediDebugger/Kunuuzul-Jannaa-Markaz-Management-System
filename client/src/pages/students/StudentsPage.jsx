import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  UserPlus,
  Search,
  Filter,
  Phone,
  BookOpen,
  History,
  X,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Edit,
  UserCheck,
  User,
  Power,
  Eye,
  Clock,
  XCircle,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { PhotoField, PrivatePhoto } from '../../components/PrivatePhoto';
import { StudentsPageContext } from './StudentsPageContext';
import StudentFilters from './StudentFilters';
import StudentList from './StudentList';
import StudentFormSection from './StudentFormSection';
import { useAsync } from '../../hooks/useAsync';
import { Button, PageHeader } from '../../components/ui';


export default function StudentsPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const { formatDateWithPref } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const [success, setSuccess] = useState('');

  // Dropdown reference data
  const [levels, setLevels] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [guardians, setGuardians] = useState([]);

  // Filters live in the URL so a refresh or the back button keeps them.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const levelFilter = searchParams.get('level') || '';
  const sessionFilter = searchParams.get('session') || '';
  const statusFilter = searchParams.get('status') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const PAGE_SIZE = 10;

  const updateParams = (updates, { resetPage = true } = {}) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === '' || value === null || value === undefined) next.delete(key);
        else next.set(key, String(value));
      });
      if (resetPage) next.delete('page');
      return next;
    }, { replace: true });
  };
  const setSearch = (value) => updateParams({ search: value });
  const setLevelFilter = (value) => updateParams({ level: value });
  const setSessionFilter = (value) => updateParams({ session: value });
  const setStatusFilter = (value) => updateParams({ status: value });
  const setPage = (value) => updateParams({ page: value }, { resetPage: false });

  // Modals & Panels
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Registration & Edit Form State
  const [formId, setFormId] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const fullName = [firstName, middleName, lastName].filter((part) => part.trim()).join(' ');
  const [sex, setSex] = useState('male');
  const [dob, setDob] = useState('2015-01-01');
  const [dobIsEstimated, setDobIsEstimated] = useState(false);
  const [levelId, setLevelId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [originalSessionId, setOriginalSessionId] = useState('');
  const [sessionChangeReason, setSessionChangeReason] = useState('');
  const [isBoarding, setIsBoarding] = useState(false);
  const [supportType, setSupportType] = useState('family_dependent');
  const [guardianId, setGuardianId] = useState('');
  const [lastUsedGuardianId, setLastUsedGuardianId] = useState('');
  const [newGuardianFirstName, setNewGuardianFirstName] = useState('');
  const [newGuardianMiddleName, setNewGuardianMiddleName] = useState('');
  const [newGuardianLastName, setNewGuardianLastName] = useState('');
  const [newGuardianPhone, setNewGuardianPhone] = useState('');
  const [newGuardianHomeNumber, setNewGuardianHomeNumber] = useState('');
  const [newGuardianPhotoData, setNewGuardianPhotoData] = useState(null);
  const [studentHomeNumber, setStudentHomeNumber] = useState('');
  const [studentPhotoData, setStudentPhotoData] = useState(null);
  const [studentPhotoUrl, setStudentPhotoUrl] = useState('');
  const [isNewGuardian, setIsNewGuardian] = useState(false);
  const [kebele, setKebele] = useState('');
  const [specificPlace, setSpecificPlace] = useState('');
  const [currentJuz, setCurrentJuz] = useState(1);
  const [customRegNumber, setCustomRegNumber] = useState('');

  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Registry tabs & registration wizard
  const activeTab = searchParams.get('tab') || 'registered';
  const setActiveTab = (value) => updateParams({ tab: value === 'registered' ? '' : value });
  const [counts, setCounts] = useState({ registered: 0, pending: 0 });
  const [formStep, setFormStep] = useState(1);
  const [paymentType, setPaymentType] = useState('');
  const [freeReason, setFreeReason] = useState('');

  // Guardians are only readable by admin and reception; other roles must not request them.
  const canReadGuardians = hasRole('admin', 'reception');

  const fetchReferenceData = async () => {
    try {
      const [levelsRes, sectionsRes, sessionsRes] = await Promise.all([
        api.academics.getLevels(),
        api.academics.getSections(),
        api.academics.getSessions(),
      ]);
      setLevels(levelsRes.data);
      setSections(sectionsRes.data);
      setSessions(sessionsRes.data);

      if (canReadGuardians) {
        const guardiansRes = await api.guardians.getAll({ limit: 100 });
        setGuardians(guardiansRes.data.guardians);
      }

      if (levelsRes.data.length > 0 && !levelId) setLevelId(levelsRes.data[0].id);
      if (sessionsRes.data.length > 0 && !sessionId) setSessionId(sessionsRes.data[0].id);
    } catch (err) {
    }
  };

  const fetchStudentsData = useCallback(async () => {
    const effectiveStatus = activeTab === 'pending' ? 'pending' : statusFilter || 'registered';
    const res = await api.students.getAll({
      search: search || undefined,
      level_id: levelFilter || undefined,
      session_id: sessionFilter || undefined,
      status: effectiveStatus || undefined,
      page,
      limit: PAGE_SIZE,
    });
    return res.data;
  }, [activeTab, statusFilter, search, levelFilter, sessionFilter, page, t]);

  const studentList = useAsync(fetchStudentsData);
  const students = studentList.data?.students || [];
  const total = studentList.data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const loading = studentList.status === 'loading' || studentList.status === 'idle';
  const [actionError, setActionError] = useState('');
  const setError = setActionError;
  const listError = studentList.status === 'error'
    ? studentList.error?.message || t('students.load_error')
    : '';
  const fetchStudents = () => studentList.run().catch(() => {});

  const fetchCounts = async () => {
    try {
      const [registeredRes, pendingRes] = await Promise.all([
        api.students.getAll({ status: 'registered', limit: 1 }),
        api.students.getAll({ status: 'pending', limit: 1 }),
      ]);
      setCounts({
        registered: registeredRes.data.total,
        pending: pendingRes.data.total,
      });
    } catch (err) {
    }
  };

  useEffect(() => {
    fetchReferenceData();
    fetchCounts();
  }, []);

  // Debounced load: a newer filter/search always cancels the pending timer, and
  // useAsync drops responses that arrive after a newer request started.
  useEffect(() => {
    const timer = setTimeout(() => {
      studentList.run().catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [search, levelFilter, sessionFilter, statusFilter, activeTab, page]);

  useEffect(() => {
    const requestedGuardianId = Number(location.state?.guardianId);
    if (!requestedGuardianId || !guardians.some((guardian) => guardian.id === requestedGuardianId)) return;

    resetForm();
    setGuardianId(String(requestedGuardianId));
    setLastUsedGuardianId(String(requestedGuardianId));
    setIsNewGuardian(false);
    setIsRegisterOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [guardians, location.pathname, location.state, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStudents();
  };

  const resetForm = () => {
    setFormId(null);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setSex('');
    setDob('2015-01-01');
    setDobIsEstimated(false);
    setLevelId(levels[0]?.id || '');
    setSectionId('');
    setSessionId(sessions[0]?.id || '');
    setIsBoarding(false);
    setSupportType('');
    setGuardianId(lastUsedGuardianId || '');
    setNewGuardianFirstName('');
    setNewGuardianMiddleName('');
    setNewGuardianLastName('');
    setNewGuardianPhone('');
    setNewGuardianHomeNumber('');
    setNewGuardianPhotoData(null);
    setStudentHomeNumber('');
    setStudentPhotoData(null);
    setStudentPhotoUrl('');
    setIsNewGuardian(false);
    setKebele('');
    setSpecificPlace('');
    setCurrentJuz(1);
    setCustomRegNumber('');
    setFormError('');
    setDuplicateWarning(null);
    setFormStep(1);
    setPaymentType('');
    setFreeReason('');
  };

  const handleOpenRegister = () => {
    resetForm();
    setIsRegisterOpen(true);
  };

  const handleOpenEdit = (student) => {
    setFormId(student.id);
    setFirstName(student.first_name || student.full_name?.split(/\s+/)[0] || '');
    setMiddleName(student.middle_name || '');
    setLastName(student.last_name || '');
    setSex(student.sex);
    setDob(student.date_of_birth.split('T')[0]);
    setDobIsEstimated(Boolean(student.dob_is_estimated));
    setLevelId(student.level_id);
    setSectionId(student.section_id || '');
    setSessionId(student.session_id);
    setOriginalSessionId(student.session_id);
    setSessionChangeReason('');
    setIsBoarding(Boolean(student.is_boarding));
    setSupportType(student.support_type);
    setGuardianId(student.guardian_id);
    setIsNewGuardian(false);
    setKebele(student.kebele || '');
    setSpecificPlace(student.specific_place || '');
    setStudentHomeNumber(student.home_number || '');
    setStudentPhotoData(null);
    setStudentPhotoUrl(student.photo_url || '');
    setCurrentJuz(student.current_juz || 1);
    setCustomRegNumber(student.registration_number);
    setFormError('');
    setDuplicateWarning(null);
    setIsEditOpen(true);
  };

  const handleOpenProfile = async (student) => {
    try {
      const res = await api.students.getById(student.id);
      setSelectedStudent(res.data);
      setIsProfileOpen(true);
    } catch (err) {
      setError(err.message || 'Failed to fetch student details');
    }
  };

  const validateBasicInfo = () => {
    if (!fullName.trim()) return 'Student name is required';
    if (!sex) return 'Sex is required';
    if (!dob) return 'Date of birth is required';
    if (!supportType) return 'Support type is required';
    if (!paymentType) return 'Payment type is required';
    if (paymentType === 'free' && !freeReason.trim()) {
      return 'Please give a reason for the free student request';
    }
    return '';
  };

  const goToStep = (step) => {
    if (step === 2) {
      const message = validateBasicInfo();
      if (message) {
        setFormError(message);
        return;
      }
    }
    if (step === 1) {
      // Basic info may change, so the duplicate check must run again
      setDuplicateWarning(null);
    }
    setFormError('');
    setFormStep(step);
  };

  const handleRegisterSubmit = (e) => {
    if (formStep === 1) {
      e.preventDefault();
      const message = validateBasicInfo();
      if (message) {
        setFormError(message);
        return;
      }
      setFormError('');
      setFormStep(2);
      return;
    }

    // Guard against jumping straight to step 2 via the tabs
    const message = validateBasicInfo();
    if (message) {
      e.preventDefault();
      setFormError(message);
      setFormStep(1);
      return;
    }
    handleCheckDuplicateAndSubmit(e);
  };

  const handleReviewRegistration = async (student, decision) => {
    try {
      await api.students.reviewRegistration(student.id, decision);
      setSuccess(
        t(decision === 'approved' ? 'students.registration_approved' : 'students.registration_rejected')
      );
      await fetchStudents();
      await fetchCounts();
    } catch (err) {
      setError(err.message || 'Failed to review student registration');
    }
  };

  // Check for duplicate on registration
  const handleCheckDuplicateAndSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      // Find guardian phone
      let checkPhone = '';
      if (isNewGuardian) {
        checkPhone = newGuardianPhone;
      } else {
        const selectedG = guardians.find((g) => g.id === Number(guardianId));
        checkPhone = selectedG?.primary_phone || '';
      }

      // Check duplicates
      if (!duplicateWarning && checkPhone) {
        const dupCheck = await api.students.checkDuplicate({
          full_name: fullName,
          date_of_birth: dob,
          guardian_phone: checkPhone,
        });

        if (dupCheck.data.isDuplicate) {
          setDuplicateWarning(dupCheck.data.duplicate);
          setIsSubmitting(false);
          return; // Pause to let user review the warning
        }
      }

      // Proceed with registration
      const payload = {
        full_name: fullName,
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        sex,
        date_of_birth: dob,
        dob_is_estimated: dobIsEstimated,
        level_id: Number(levelId),
        section_id: sectionId ? Number(sectionId) : null,
        session_id: Number(sessionId),
        is_boarding: isBoarding,
        support_type: supportType,
        kebele,
        specific_place: specificPlace,
        home_number: studentHomeNumber,
        current_juz: Number(currentJuz),
        ...(studentPhotoData !== null ? { photo_data: studentPhotoData } : {}),
        custom_reg_number: customRegNumber || undefined,
        payment_type: paymentType || undefined,
        free_reason: paymentType === 'free' ? freeReason.trim() : undefined,
      };

      if (isNewGuardian) {
        payload.guardian_data = {
          first_name: newGuardianFirstName,
          middle_name: newGuardianMiddleName,
          last_name: newGuardianLastName,
          full_name: [newGuardianFirstName, newGuardianMiddleName, newGuardianLastName]
            .filter((part) => part.trim()).join(' '),
          primary_phone: newGuardianPhone,
          home_number: newGuardianHomeNumber,
          photo_data: newGuardianPhotoData,
        };
      } else {
        payload.guardian_id = Number(guardianId);
      }

      const registrationResponse = await api.students.register(payload);
      const savedGuardianId = isNewGuardian
        ? String(registrationResponse.data.guardian_id)
        : String(guardianId);
      setLastUsedGuardianId(savedGuardianId);
      setGuardianId(savedGuardianId);
      setIsRegisterOpen(false);
      setSearchParams({ tab: 'pending' }, { replace: true });
      setSuccess(t('students.registration_submitted'));
      await fetchCounts();
      await fetchReferenceData();
    } catch (err) {
      setFieldErrors(Object.fromEntries(
        (Array.isArray(err.errors) ? err.errors : [])
          .filter((item) => item.field)
          .map((item) => [item.field, item.message])
      ));
      setFormError(err.message || 'Failed to register student');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setFormError('');
    if (Number(sessionId) !== Number(originalSessionId)) {
      setFormError('Schedule the session change separately; other unsaved student details will not be included.');
      return;
    }
    setIsSubmitting(true);

    try {
      await api.students.update(formId, {
        full_name: fullName,
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        sex,
        date_of_birth: dob,
        dob_is_estimated: dobIsEstimated,
        level_id: Number(levelId),
        section_id: sectionId ? Number(sectionId) : null,
        is_boarding: isBoarding,
        support_type: supportType,
        guardian_id: Number(guardianId),
        kebele,
        specific_place: specificPlace,
        home_number: studentHomeNumber,
        current_juz: Number(currentJuz),
        ...(studentPhotoData !== null ? { photo_data: studentPhotoData } : {}),
      });

      setIsEditOpen(false);
      setSuccess('Student details updated successfully (audit logged).');
      fetchStudents();
    } catch (err) {
      setFieldErrors(Object.fromEntries(
        (Array.isArray(err.errors) ? err.errors : [])
          .filter((item) => item.field)
          .map((item) => [item.field, item.message])
      ));
      setFormError(err.message || 'Failed to update student');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleScheduleSessionChange = async () => {
    setFormError('');
    if (!formId || !sessionChangeReason.trim()) {
      setFormError('A reason is required to schedule a session change.');
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await api.students.scheduleSessionChange(formId, {
        new_session_id: Number(sessionId),
        reason: sessionChangeReason.trim(),
      });
      setIsEditOpen(false);
      setSuccess(
        `Session change scheduled for ${response.data.effective_date}. ` +
        `Next-month fee: ${Number(response.data.new_fee).toFixed(2)} ETB; ` +
        `amount outstanding for that month: ${Number(response.data.outstanding_difference).toFixed(2)} ETB; ` +
        `credit issued: ${Number(response.data.credit_amount).toFixed(2)} ETB.`
      );
      await fetchStudents();
    } catch (err) {
      setFormError(err.message || 'Failed to schedule session change');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (student, reason) => {
    const newStatus = student.status === 'active' ? 'inactive' : 'active';
    try {
      await api.students.toggleStatus(student.id, newStatus, reason);
      setSuccess(`Student marked as ${newStatus}`);
      fetchStudents();
    } catch (err) {
      setError(err.message || 'Failed to toggle student status');
    }
  };

  const selectedRegistrationGuardian = guardians.find((guardian) => guardian.id === Number(guardianId));

  const pageValue = {
    students,
    total,
    loading,
    listError,
    success,
    levels,
    sections,
    sessions,
    guardians,
    search,
    levelFilter,
    sessionFilter,
    statusFilter,
    isRegisterOpen,
    isEditOpen,
    isProfileOpen,
    selectedStudent,
    formId,
    firstName,
    middleName,
    lastName,
    fullName,
    sex,
    dob,
    dobIsEstimated,
    setDobIsEstimated,
    levelId,
    sectionId,
    sessionId,
    originalSessionId,
    sessionChangeReason,
    isBoarding,
    supportType,
    guardianId,
    lastUsedGuardianId,
    newGuardianFirstName,
    newGuardianMiddleName,
    newGuardianLastName,
    newGuardianPhone,
    newGuardianHomeNumber,
    newGuardianPhotoData,
    studentHomeNumber,
    studentPhotoData,
    studentPhotoUrl,
    isNewGuardian,
    kebele,
    specificPlace,
    currentJuz,
    customRegNumber,
    formError,
    fieldErrors,
    duplicateWarning,
    isSubmitting,
    activeTab,
    counts,
    formStep,
    paymentType,
    freeReason,
    fetchReferenceData,
    fetchStudents,
    fetchCounts,
    resetForm,
    handleOpenRegister,
    handleOpenEdit,
    handleOpenProfile,
    validateBasicInfo,
    goToStep,
    handleRegisterSubmit,
    handleReviewRegistration,
    handleCheckDuplicateAndSubmit,
    handleUpdateStudent,
    handleScheduleSessionChange,
    handleToggleStatus,
    handleSearchSubmit,
    selectedRegistrationGuardian,
    hasRole,
    formatDateWithPref,
    setSuccess,
    setLevels,
    setSections,
    setSessions,
    setGuardians,
    setSearch,
    setLevelFilter,
    setSessionFilter,
    setStatusFilter,
    setIsRegisterOpen,
    setIsEditOpen,
    setIsProfileOpen,
    setSelectedStudent,
    setFormId,
    setFirstName,
    setMiddleName,
    setLastName,
    setSex,
    setDob,
    setLevelId,
    setSectionId,
    setSessionId,
    setOriginalSessionId,
    setSessionChangeReason,
    setIsBoarding,
    setSupportType,
    setGuardianId,
    setLastUsedGuardianId,
    setNewGuardianFirstName,
    setNewGuardianMiddleName,
    setNewGuardianLastName,
    setNewGuardianPhone,
    setNewGuardianHomeNumber,
    setNewGuardianPhotoData,
    setStudentHomeNumber,
    setStudentPhotoData,
    setStudentPhotoUrl,
    setIsNewGuardian,
    setKebele,
    setSpecificPlace,
    setCurrentJuz,
    setCustomRegNumber,
    setFormError,
    setFieldErrors,
    setDuplicateWarning,
    setIsSubmitting,
    setActiveTab,
    setCounts,
    setFormStep,
    setPaymentType,
    setFreeReason,
    totalPages,
    page,
    pageSize: PAGE_SIZE,
    setPage,
    canReadGuardians,
    canReadPhotos: hasRole('admin', 'reception', 'teacher', 'parent', 'student'),
    canManageStudents: hasRole('admin', 'reception'),
    canReviewRegistrations: hasRole('admin'),
    canViewProfile: hasRole('admin', 'reception', 'teacher', 'parent', 'student'),
  };

  return (
    <StudentsPageContext.Provider value={pageValue}>
    <div className="space-y-6">
      <PageHeader
        title={t('students.title')}
        subtitle={t('students.subtitle')}
        actions={hasRole('admin', 'reception') && (
          <Button onClick={handleOpenRegister}>
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            {t('students.new_register')}
          </Button>
        )}
      />

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4 text-emerald-500" /></button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-danger-soft border border-danger/30 text-danger-strong text-sm rounded-control flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError('')} aria-label={t('common.close')}><X className="w-4 h-4" /></button>
        </div>
      )}
        <StudentFilters />
        <StudentList />
        <StudentFormSection />
      </div>
    </StudentsPageContext.Provider>
  );
}
