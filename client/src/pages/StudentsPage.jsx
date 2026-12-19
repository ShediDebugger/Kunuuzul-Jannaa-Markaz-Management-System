import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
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
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { PhotoField, PrivatePhoto } from '../components/PrivatePhoto';

function NameFields({ scope, firstName, middleName, lastName, setFirstName, setMiddleName, setLastName, t }) {
  const fields = [
    [t(`${scope}.first_name`), firstName, setFirstName, true],
    [t(`${scope}.middle_name`), middleName, setMiddleName, false],
    [t(`${scope}.last_name`), lastName, setLastName, false],
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:col-span-2">
      {fields.map(([label, value, setter, required]) => (
        <div key={label}>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            {label}{required ? ' *' : ''}
          </label>
          <input
            type="text"
            required={required}
            value={value}
            onChange={(event) => setter(event.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      ))}
    </div>
  );
}

export default function StudentsPage() {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const { formatDateWithPref } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dropdown reference data
  const [levels, setLevels] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [guardians, setGuardians] = useState([]);

  // Filters
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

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
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Registry tabs & registration wizard
  const [activeTab, setActiveTab] = useState('registered');
  const [counts, setCounts] = useState({ registered: 0, pending: 0 });
  const [formStep, setFormStep] = useState(1);
  const [paymentType, setPaymentType] = useState('');
  const [freeReason, setFreeReason] = useState('');

  const fetchReferenceData = async () => {
    try {
      const [levelsRes, sectionsRes, sessionsRes, guardiansRes] = await Promise.all([
        api.academics.getLevels(),
        api.academics.getSections(),
        api.academics.getSessions(),
        api.guardians.getAll({ limit: 100 }),
      ]);
      setLevels(levelsRes.data);
      setSections(sectionsRes.data);
      setSessions(sessionsRes.data);
      setGuardians(guardiansRes.data.guardians);

      if (levelsRes.data.length > 0 && !levelId) setLevelId(levelsRes.data[0].id);
      if (sessionsRes.data.length > 0 && !sessionId) setSessionId(sessionsRes.data[0].id);
    } catch (err) {
    }
  };

  const fetchStudents = async (overrides = {}) => {
    setLoading(true);
    setError('');
    try {
      const tab = overrides.tab !== undefined ? overrides.tab : activeTab;
      // Pending tab shows only unreviewed registrations; registered tab hides them.
      const effectiveStatus =
        overrides.status !== undefined
          ? overrides.status
          : tab === 'pending'
            ? 'pending'
            : statusFilter || 'registered';
      const res = await api.students.getAll({
        search: overrides.search !== undefined ? overrides.search : (search || undefined),
        level_id: overrides.level_id !== undefined ? overrides.level_id : (levelFilter || undefined),
        session_id: overrides.session_id !== undefined ? overrides.session_id : (sessionFilter || undefined),
        status: effectiveStatus || undefined,
      });
      setStudents(res.data.students);
      setTotal(res.data.total);
    } catch (err) {
      setStudents([]);
      setTotal(0);
      setError(err.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => {
    fetchStudents();
  }, [levelFilter, sessionFilter, statusFilter, activeTab]);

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
    setFirstName(student.first_name || '');
    setMiddleName(student.middle_name || '');
    setLastName(student.last_name || '');
    setSex(student.sex);
    setDob(student.date_of_birth.split('T')[0]);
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
      setSearch('');
      setLevelFilter('');
      setSessionFilter('');
      setStatusFilter('');
      setActiveTab('pending');
      setSuccess(t('students.registration_submitted'));
      await fetchStudents({ search: '', level_id: '', session_id: '', status: 'pending' });
      await fetchCounts();
      await fetchReferenceData();
    } catch (err) {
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

  const handleToggleStatus = async (student) => {
    const newStatus = student.status === 'active' ? 'inactive' : 'active';
    try {
      await api.students.toggleStatus(student.id, newStatus);
      setSuccess(`Student marked as ${newStatus}`);
      fetchStudents();
    } catch (err) {
      setError(err.message || 'Failed to toggle student status');
    }
  };

  const selectedRegistrationGuardian = guardians.find((guardian) => guardian.id === Number(guardianId));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-800 to-brand-900 rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">{t('students.title')}</h2>
          <p className="text-xs sm:text-sm text-brand-100 mt-1">{t('students.subtitle')}</p>
        </div>
        {hasRole('admin', 'reception') && (
          <button
            onClick={handleOpenRegister}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-brand-800 hover:bg-brand-50 rounded-xl text-sm font-semibold shadow-sm transition self-start sm:self-auto"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t('students.new_register')}</span>
          </button>
        )}
      </div>

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4 text-emerald-500" /></button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-4 h-4 text-red-500" /></button>
        </div>
      )}

      {/* Tabs + Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-gray-200 text-xs sm:text-sm overflow-x-auto bg-gray-50/60">
          <button
            onClick={() => setActiveTab('registered')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
              activeTab === 'registered'
                ? 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                : 'text-gray-500 border border-transparent hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>{t('students.registered_students')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold">
              {counts.registered}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
              activeTab === 'pending'
                ? 'bg-white text-amber-700 border border-gray-200 shadow-sm'
                : 'text-gray-500 border border-transparent hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{t('students.waiting_approval')}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                counts.pending > 0 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {counts.pending}
            </span>
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.search_students')}
            </label>
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, lifetime ID, or guardian phone..."
                className="w-full ps-9 pe-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-gray-400" />
            </form>
          </div>

          {/* Level Filter */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.filter_level')}
            </label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="">All Levels</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>{l.code} ({l.name})</option>
              ))}
            </select>
          </div>

          {/* Session Filter */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.filter_session')}
            </label>
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="">All Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter (registered tab only) */}
          {activeTab === 'registered' && (
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
                {t('students.filter_status')}
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="active">{t('common.active')}</option>
                <option value="inactive">{t('common.inactive')}</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead className="bg-gray-50 text-gray-500 border-b border-gray-200 uppercase text-[11px] font-bold">
              <tr>
                <th className="px-4 py-3 text-start">{t('students.id')}</th>
                <th className="px-4 py-3 text-start">{t('students.picture')}</th>
                <th className="px-4 py-3 text-start">{t('students.full_name')}</th>
                <th className="px-4 py-3 text-start">{t('students.age')}</th>
                <th className="px-4 py-3 text-start">{t('students.level')}</th>
                <th className="px-4 py-3 text-start">{t('students.session')}</th>
                <th className="px-4 py-3 text-start">{t('students.payment')}</th>
                <th className="px-4 py-3 text-end">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-red-700" role="alert">
                    {error}
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                    {t('common.no_data')}
                  </td>
                </tr>
              ) : (
                students.map((stu) => (
                  <tr
                    key={stu.id}
                    className={`hover:bg-gray-50/80 transition-colors ${
                      stu.status === 'inactive' ? 'opacity-70' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleOpenProfile(stu)}
                        className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline text-xs"
                      >
                        {stu.registration_number}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden">
                        {stu.photo_url ? (
                          <PrivatePhoto
                            entity="students"
                            id={stu.id}
                            alt={stu.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900 flex items-center gap-1.5 flex-wrap">
                        <span>{stu.full_name}</span>
                        {stu.status === 'pending' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            {t('common.pending')}
                          </span>
                        )}
                        {stu.status === 'inactive' && (
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 text-[10px] font-bold">
                            {t('common.inactive')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{stu.age ?? '-'}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{stu.level_code}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold whitespace-nowrap">
                        {stu.session_name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {stu.free_status === 'approved' ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                          {t('students.free')}
                        </span>
                      ) : stu.free_status === 'pending' ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold whitespace-nowrap">
                          {t('students.free_pending')}
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-gray-50 text-gray-600 border border-gray-200 text-[11px] font-semibold">
                          {t('students.payment_option')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenProfile(stu)}
                          className="p-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                          title={t('students.view_profile')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {activeTab === 'pending' ? (
                          hasRole('admin') && (
                            <>
                              <button
                                onClick={() => handleReviewRegistration(stu, 'approved')}
                                className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
                                title={t('students.approve_registration')}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleReviewRegistration(stu, 'rejected')}
                                className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition shadow-sm"
                                title={t('students.reject_registration')}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )
                        ) : (
                          hasRole('admin', 'reception') && (
                            <>
                              <button
                                onClick={() => handleOpenEdit(stu)}
                                className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
                                title={t('common.edit')}
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleToggleStatus(stu)}
                                className={`p-1.5 rounded-lg text-white transition shadow-sm ${
                                  stu.status === 'active'
                                    ? 'bg-red-600 hover:bg-red-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                                title={stu.status === 'active' ? t('students.deactivate') : t('students.reactivate')}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registration Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">{t('students.register_student')}</h3>
                <p className="text-xs text-gray-500">
                  Auto-generates sequential registration number • Requires admin approval
                </p>
              </div>
              <button onClick={() => setIsRegisterOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Wizard step tabs */}
            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className={`flex-1 text-start px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  formStep === 1
                    ? 'border-brand-300 bg-brand-50 text-brand-800'
                    : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                {t('students.basic_information')}
              </button>
              <button
                type="button"
                onClick={() => goToStep(2)}
                className={`flex-1 text-start px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  formStep === 2
                    ? 'border-brand-300 bg-brand-50 text-brand-800'
                    : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                {t('students.academic_guardian')}
              </button>
            </div>

            {duplicateWarning && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>{t('students.duplicate_warning')}</span>
                </div>
                <p>
                  Found: <strong>{duplicateWarning.full_name}</strong> ({duplicateWarning.registration_number}) - DOB: {duplicateWarning.date_of_birth?.split('T')[0]}.
                </p>
                <p className="italic">Click "Confirm & Save Anyway" if this is a different student.</p>
              </div>
            )}

            {formError && (
              <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-4 mt-4">
              {formStep === 1 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <NameFields
                      scope="students"
                      firstName={firstName}
                      middleName={middleName}
                      lastName={lastName}
                      setFirstName={setFirstName}
                      setMiddleName={setMiddleName}
                      setLastName={setLastName}
                      t={t}
                    />
                    <div className="sm:col-span-2">
                      <PhotoField
                        entity="students"
                        photoData={studentPhotoData}
                        setPhotoData={setStudentPhotoData}
                        currentPhoto={studentPhotoUrl}
                        onError={setFormError}
                        label={t('students.photo')}
                        invalidMessage={t('students.photo_invalid')}
                        readErrorMessage={t('students.photo_read_error')}
                        removeLabel={t('students.photo_remove')}
                        cameraLabels={{
                          open: t('students.photo_camera'),
                          title: t('students.photo_camera_title'),
                          starting: t('students.photo_camera_starting'),
                          error: t('students.photo_camera_error'),
                          unavailable: t('students.photo_camera_unavailable'),
                          capture: t('students.photo_camera_capture'),
                          captureError: t('students.photo_camera_capture_error'),
                          retry: t('students.photo_camera_retry'),
                          cancel: t('common.cancel'),
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.sex')} *
                      </label>
                      <select
                        required
                        value={sex}
                        onChange={(e) => setSex(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        <option value="">{t('students.choose')}</option>
                        <option value="male">{t('common.male')}</option>
                        <option value="female">{t('common.female')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.dob')} *
                      </label>
                      <input
                        type="date"
                        required
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.support_type')} *
                      </label>
                      <select
                        required
                        value={supportType}
                        onChange={(e) => setSupportType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        <option value="">{t('students.choose')}</option>
                        <option value="family_dependent">{t('students.family_dependent')}</option>
                        <option value="independent">{t('students.independent')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.payment')} *
                      </label>
                      <select
                        required
                        value={paymentType}
                        onChange={(e) => setPaymentType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        <option value="">{t('students.choose')}</option>
                        <option value="payment">{t('students.payment_option')}</option>
                        <option value="free">{t('students.free')}</option>
                      </select>
                    </div>

                    {paymentType === 'free' && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          {t('students.free_reason')} *
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={freeReason}
                          onChange={(e) => setFreeReason(e.target.value)}
                          placeholder="Why does this student need free status?"
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                        <p className="text-[11px] text-amber-700 mt-1">{t('students.free_reason_hint')}</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.level')} *
                      </label>
                      <select
                        value={levelId}
                        onChange={(e) => setLevelId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        {levels.map((lvl) => (
                          <option key={lvl.id} value={lvl.id}>
                            {lvl.code} - {lvl.name} ({lvl.track})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.section')} ({t('guardians.optional')})
                      </label>
                      <select
                        value={sectionId}
                        onChange={(e) => setSectionId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        <option value="">{t('students.unassigned')}</option>
                        {sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.session')} *
                      </label>
                      <select
                        value={sessionId}
                        onChange={(e) => setSessionId(e.target.value)}
                        disabled={!hasRole('admin')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                      >
                        {sessions.map((ses) => (
                          <option key={ses.id} value={ses.id}>
                            {ses.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {Number(sessionId) !== Number(originalSessionId) && hasRole('admin') && (
                      <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
                        <p className="text-xs text-amber-900">
                          This change starts on the first day of next month. The current month and its receipts remain unchanged; no proration is applied. Scheduling this change will not save other unsaved student details.
                        </p>
                        <label className="block text-xs font-semibold text-gray-700">
                          Reason for session change *
                        </label>
                        <textarea
                          required
                          maxLength={255}
                          value={sessionChangeReason}
                          onChange={(event) => setSessionChangeReason(event.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.current_juz')} (1 - 30)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={currentJuz}
                        onChange={(e) => setCurrentJuz(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-4">
                      <input
                        type="checkbox"
                        id="isBoardingCheck"
                        checked={isBoarding}
                        onChange={(e) => setIsBoarding(e.target.checked)}
                        className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer"
                      />
                      <label htmlFor="isBoardingCheck" className="text-xs font-semibold text-gray-700 cursor-pointer">
                        {t('students.boarding')} (Dormitory student)
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Custom Reg. No (Optional, for migrated students)
                      </label>
                      <input
                        type="text"
                        value={customRegNumber}
                        onChange={(e) => setCustomRegNumber(e.target.value)}
                        placeholder="Leave blank for auto-number"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>

                  {/* Guardian Selection Section */}
                  <div className="pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                        Guardian Information *
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsNewGuardian(!isNewGuardian)}
                        className="text-xs text-brand-700 hover:underline font-semibold"
                      >
                        {isNewGuardian ? 'Select Existing Guardian' : '+ New Guardian'}
                      </button>
                    </div>

                    {isNewGuardian ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                        <NameFields
                          scope="guardians"
                          firstName={newGuardianFirstName}
                          middleName={newGuardianMiddleName}
                          lastName={newGuardianLastName}
                          setFirstName={setNewGuardianFirstName}
                          setMiddleName={setNewGuardianMiddleName}
                          setLastName={setNewGuardianLastName}
                          t={t}
                        />
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Guardian Primary Phone *
                          </label>
                          <input
                            type="text"
                            required
                            value={newGuardianPhone}
                            onChange={(e) => setNewGuardianPhone(e.target.value)}
                            placeholder="+251911..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            {t('guardians.home_number')}
                          </label>
                          <input
                            type="text"
                            value={newGuardianHomeNumber}
                            onChange={(event) => setNewGuardianHomeNumber(event.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <PhotoField
                            entity="guardians"
                            photoData={newGuardianPhotoData}
                            setPhotoData={setNewGuardianPhotoData}
                            onError={setFormError}
                            label={t('guardians.photo')}
                            invalidMessage={t('guardians.photo_invalid')}
                            readErrorMessage={t('guardians.photo_read_error')}
                            removeLabel={t('guardians.photo_remove')}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-600">{t('students.guardian_reuse_note')}</p>
                        <select
                          value={guardianId}
                          onChange={(e) => setGuardianId(e.target.value)}
                          required
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                        >
                          <option value="">{t('students.select_existing_guardian')}</option>
                          {guardians.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.full_name} ({g.primary_phone})
                            </option>
                          ))}
                        </select>
                        {selectedRegistrationGuardian && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                            <div className="font-semibold">{selectedRegistrationGuardian.full_name}</div>
                            <div className="mt-1">{selectedRegistrationGuardian.primary_phone}</div>
                            {selectedRegistrationGuardian.secondary_phone && (
                              <div className="mt-1">{selectedRegistrationGuardian.secondary_phone}</div>
                            )}
                            {selectedRegistrationGuardian.relationship && (
                              <div className="mt-1">{selectedRegistrationGuardian.relationship}</div>
                            )}
                            {selectedRegistrationGuardian.address && (
                              <div className="mt-1">{selectedRegistrationGuardian.address}</div>
                            )}
                            <div className="mt-1 text-emerald-800">
                              {t('students.guardian_linked_student_count', {
                                count: selectedRegistrationGuardian.student_count,
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.kebele')}
                      </label>
                      <input
                        type="text"
                        value={kebele}
                        onChange={(e) => setKebele(e.target.value)}
                        placeholder="Kebele / Aanaa"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.home_number')}
                      </label>
                      <input
                        type="text"
                        value={studentHomeNumber}
                        onChange={(e) => setStudentHomeNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t('students.specific_place')}
                      </label>
                      <input
                        type="text"
                        value={specificPlace}
                        onChange={(e) => setSpecificPlace(e.target.value)}
                        placeholder="Ganda / Specific location"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                {formStep === 2 && (
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
                  >
                    {t('students.back')}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm disabled:opacity-50"
                >
                  {formStep === 1
                    ? t('students.next')
                    : duplicateWarning
                      ? 'Confirm & Save Anyway'
                      : t('students.register_student')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">{t('students.edit_student')}</h3>
                <p className="text-xs text-gray-500 font-mono">{customRegNumber}</p>
              </div>
              <button onClick={() => setIsEditOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateStudent} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NameFields
                  scope="students"
                  firstName={firstName}
                  middleName={middleName}
                  lastName={lastName}
                  setFirstName={setFirstName}
                  setMiddleName={setMiddleName}
                  setLastName={setLastName}
                  t={t}
                />
                <div className="sm:col-span-2">
                  <PhotoField
                    entity="students"
                    id={formId}
                    photoData={studentPhotoData}
                    setPhotoData={setStudentPhotoData}
                    currentPhoto={studentPhotoUrl}
                    onError={setFormError}
                    label={t('students.photo')}
                    invalidMessage={t('students.photo_invalid')}
                    readErrorMessage={t('students.photo_read_error')}
                    removeLabel={t('students.photo_remove')}
                    cameraLabels={{
                      open: t('students.photo_camera'),
                      title: t('students.photo_camera_title'),
                      starting: t('students.photo_camera_starting'),
                      error: t('students.photo_camera_error'),
                      unavailable: t('students.photo_camera_unavailable'),
                      capture: t('students.photo_camera_capture'),
                      captureError: t('students.photo_camera_capture_error'),
                      retry: t('students.photo_camera_retry'),
                      cancel: t('common.cancel'),
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.sex')} *
                  </label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="male">{t('common.male')}</option>
                    <option value="female">{t('common.female')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.dob')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.level')} *
                  </label>
                  <select
                    value={levelId}
                    onChange={(e) => setLevelId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                  >
                    {levels.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.code} - {lvl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.section')} ({t('guardians.optional')})
                  </label>
                  <select
                    value={sectionId}
                    onChange={(e) => setSectionId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                  >
                    <option value="">{t('students.unassigned')}</option>
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.session')} *
                  </label>
                  <select
                    value={sessionId}
                    onChange={(e) => setSessionId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                  >
                    {sessions.map((ses) => (
                      <option key={ses.id} value={ses.id}>
                        {ses.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('students.current_juz')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={currentJuz}
                    onChange={(e) => setCurrentJuz(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Guardian
                  </label>
                  <select
                    value={guardianId}
                    onChange={(e) => setGuardianId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                  >
                    {guardians.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.full_name} ({g.primary_phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-gray-100 pt-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{t('students.kebele')}</label>
                  <input
                    type="text"
                    value={kebele}
                    onChange={(event) => setKebele(event.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{t('students.specific_place')}</label>
                  <input
                    type="text"
                    value={specificPlace}
                    onChange={(event) => setSpecificPlace(event.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">{t('students.home_number')}</label>
                  <input
                    type="text"
                    value={studentHomeNumber}
                    onChange={(event) => setStudentHomeNumber(event.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="editBoardingCheck"
                  checked={isBoarding}
                  onChange={(e) => setIsBoarding(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer"
                />
                <label htmlFor="editBoardingCheck" className="text-xs font-semibold text-gray-700 cursor-pointer">
                  {t('students.boarding')}
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || Number(sessionId) !== Number(originalSessionId)}
                  className="px-5 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm disabled:opacity-50"
                >
                  {t('common.save')}
                </button>
                {Number(sessionId) !== Number(originalSessionId) && hasRole('admin') && (
                  <button
                    type="button"
                    onClick={handleScheduleSessionChange}
                    disabled={isSubmitting || !sessionChangeReason.trim()}
                    className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-semibold shadow-sm disabled:opacity-50"
                  >
                    Schedule next-month change
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile & Audit History Modal */}
      {isProfileOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedStudent.full_name}</h3>
                <p className="text-xs text-brand-800 font-mono font-bold">
                  {selectedStudent.registration_number}
                </p>
              </div>
              <button onClick={() => setIsProfileOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedStudent.photo_url && (
              <PrivatePhoto
                entity="students"
                id={selectedStudent.id}
                alt={selectedStudent.full_name}
                className="mt-4 h-24 w-24 rounded-full object-cover"
              />
            )}
            <div className="grid grid-cols-2 gap-3 py-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 font-medium">Level & Track</span>
                <div className="font-bold text-gray-900 mt-0.5">
                  {selectedStudent.level_name} ({selectedStudent.level_code})
                </div>
                <div className="text-[11px] text-gray-500">{selectedStudent.track}</div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 font-medium">Section & Session</span>
                <div className="font-bold text-gray-900 mt-0.5">
                  {selectedStudent.section_name || t('students.unassigned')}
                </div>
                <div className="text-[11px] text-gray-500">{selectedStudent.session_name}</div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 font-medium">Current Juz</span>
                <div className="font-bold text-emerald-800 text-sm mt-0.5">
                  Juz {selectedStudent.current_juz} / 30
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 font-medium">Guardian</span>
                <div className="font-bold text-gray-900 mt-0.5">{selectedStudent.guardian_name}</div>
                <div className="text-[11px] text-gray-500 font-mono">{selectedStudent.guardian_phone}</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <span className="text-gray-400 font-medium">{t('students.home_number')}</span>
                <div className="font-bold text-gray-900 mt-0.5">{selectedStudent.home_number || '-'}</div>
              </div>
            </div>

            {/* Audit History (Manual M15 requirement) */}
            <div className="mt-2 pt-3 border-t border-gray-100">
              <div className="flex items-center gap-2 font-bold text-xs text-gray-800 uppercase tracking-wider mb-2">
                <History className="w-4 h-4 text-gray-500" />
                <span>{t('students.history')}</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedStudent.audit_history?.map((log, idx) => (
                  <div key={idx} className="p-2.5 bg-gray-50 rounded-lg text-[11px] border border-gray-100">
                    <div className="flex items-center justify-between text-gray-700 font-semibold">
                      <span>{log.action}</span>
                      <span className="text-gray-400 text-[10px]">
                        {formatDateWithPref(log.created_at)}
                      </span>
                    </div>
                    <div className="text-gray-500 text-[10px] mt-0.5">
                      By: {log.actor_name || log.username || 'System'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 mt-4">
              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
