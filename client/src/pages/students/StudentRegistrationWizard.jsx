import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Check, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import DatePicker from '../../components/ui/DatePicker';
import Dialog from '../../components/ui/Dialog';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { useToast } from '../../components/ui/Toast';
import { useStudentsPage } from './StudentsPageContext';
import GuardianPicker from './GuardianPicker';
import SessionChangeSection from './SessionChangeSection';
import StudentPhotoField from './StudentPhotoField';

/**
 * Two-step registration wizard. All handlers, payloads and validation stay in
 * the container; this component only renders them with the design system.
 */
export default function StudentRegistrationWizard() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const {
    isRegisterOpen, setIsRegisterOpen, formStep, goToStep, isSubmitting,
    firstName, middleName, lastName, setFirstName, setMiddleName, setLastName,
    sex, setSex, dob, setDob, dobIsEstimated, setDobIsEstimated, supportType, setSupportType,
    paymentType, setPaymentType, freeReason, setFreeReason,
    levelId, setLevelId, sectionId, setSectionId, sessionId, setSessionId,
    currentJuz, setCurrentJuz, isBoarding, setIsBoarding,
    customRegNumber, setCustomRegNumber, kebele, setKebele,
    specificPlace, setSpecificPlace, studentHomeNumber, setStudentHomeNumber,
    studentPhotoData, setStudentPhotoData, studentPhotoUrl,
    newGuardianPhotoData, setNewGuardianPhotoData, newGuardianFirstName,
    newGuardianMiddleName, newGuardianLastName, newGuardianPhone,
    newGuardianHomeNumber, setNewGuardianFirstName, setNewGuardianMiddleName,
    setNewGuardianLastName, setNewGuardianPhone, setNewGuardianHomeNumber,
    levels, sections, sessions, hasRole, canReadPhotos,
    duplicateWarning, fieldErrors, formError, setFormError, setFieldErrors,
    handleRegisterSubmit, resetForm,
  } = useStudentsPage();

  const [confirmClose, setConfirmClose] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!isRegisterOpen) { setDirty(false); return undefined; }
    const beforeUnload = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [isRegisterOpen, dirty]);

  useEffect(() => {
    if (formError && !Object.keys(fieldErrors).length) {
      showToast(formError, 'error');
    }
  }, [formError, fieldErrors, showToast]);

  if (!isRegisterOpen) return null;

  const close = () => {
    if (dirty) setConfirmClose(true);
    else { resetForm(); setIsRegisterOpen(false); }
  };

  const mark = (setter) => (value) => { setDirty(true); setter(value); };
  const fieldError = (name) => fieldErrors[name];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/50 p-0 sm:items-center sm:p-4">
      <Card className="flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-b-none sm:rounded-card">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 p-4">
          <div className="text-start">
            <h2 className="text-xl font-semibold text-neutral-900">{t('students.register_student')}</h2>
            <p className="text-sm text-neutral-600">{t('students.register_note')}</p>
          </div>
          <Button variant="ghost" size="sm" aria-label={t('common.close')} onClick={close}>
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        </div>

        {/* Progress indicator */}
        <ol className="flex gap-2 border-b border-neutral-200 px-4 py-3" aria-label={t('students.wizard_progress')}>
          {[1, 2].map((step) => (
            <li key={step} className="flex flex-1 items-center gap-2">
              <span
                aria-current={formStep === step ? 'step' : undefined}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-pill text-sm font-bold ${
                  formStep === step ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-800'
                }`}
              >
                {formStep > step ? <Check aria-hidden="true" className="h-4 w-4" /> : step}
              </span>
              <span className="truncate text-sm font-semibold text-neutral-800">
                {t(step === 1 ? 'students.basic_information' : 'students.academic_guardian')}
              </span>
            </li>
          ))}
        </ol>

        <form onSubmit={handleRegisterSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {duplicateWarning && (
              <div className="space-y-1 rounded-control border border-warning/30 bg-warning-soft p-3 text-sm text-warning-strong">
                <p className="flex items-center gap-2 font-bold">
                  <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                  {t('students.duplicate_warning')}
                </p>
                <p>{duplicateWarning.full_name} ({duplicateWarning.registration_number}) · {duplicateWarning.guardian_phone}</p>
                <p className="text-sm">{t('students.duplicate_confirm_hint')}</p>
              </div>
            )}

            {formStep === 1 ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormField id="reg-first" label={t('students.first_name')} required error={fieldError('first_name')}>
                    <Input id="reg-first" value={firstName} onChange={(e) => mark(setFirstName)(e.target.value)} required />
                  </FormField>
                  <FormField id="reg-middle" label={t('students.middle_name')} error={fieldError('middle_name')}>
                    <Input id="reg-middle" value={middleName} onChange={(e) => mark(setMiddleName)(e.target.value)} />
                  </FormField>
                  <FormField id="reg-last" label={t('students.last_name')} error={fieldError('last_name')}>
                    <Input id="reg-last" value={lastName} onChange={(e) => mark(setLastName)(e.target.value)} />
                  </FormField>
                </div>

                <StudentPhotoField
                  entity="students"
                  photoData={studentPhotoData}
                  setPhotoData={mark(setStudentPhotoData)}
                  currentPhoto={studentPhotoUrl}
                  onError={setFormError}
                  label={t('students.photo')}
                  invalidMessage={t('students.photo_invalid')}
                  readErrorMessage={t('students.photo_read_error')}
                  canReadPhotos={canReadPhotos}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="reg-sex" label={t('students.sex')} required error={fieldError('sex')}>
                    <Select id="reg-sex" value={sex} onChange={(e) => mark(setSex)(e.target.value)} required>
                      <option value="">{t('students.choose')}</option>
                      <option value="male">{t('common.male')}</option>
                      <option value="female">{t('common.female')}</option>
                    </Select>
                  </FormField>
                  <FormField id="reg-dob" label={t('students.dob')} required error={fieldError('date_of_birth')}>
                    <DatePicker id="reg-dob" value={dob} onChange={mark(setDob)} onEstimatedChange={setDobIsEstimated} required max={new Date().toISOString().slice(0, 10)} />
                  </FormField>
                  <FormField id="reg-support" label={t('students.support_type')} required error={fieldError('support_type')}>
                    <Select id="reg-support" value={supportType} onChange={(e) => mark(setSupportType)(e.target.value)} required>
                      <option value="">{t('students.choose')}</option>
                      <option value="family_dependent">{t('students.family_dependent')}</option>
                      <option value="independent">{t('students.independent')}</option>
                    </Select>
                  </FormField>
                  <FormField id="reg-payment" label={t('students.payment')} required>
                    <Select id="reg-payment" value={paymentType} onChange={(e) => mark(setPaymentType)(e.target.value)} required>
                      <option value="">{t('students.choose')}</option>
                      <option value="payment">{t('students.payment_option')}</option>
                      <option value="free">{t('students.free')}</option>
                    </Select>
                  </FormField>
                  {paymentType === 'free' && (
                    <FormField id="reg-free-reason" label={t('students.free_reason')} required error={fieldError('free_reason')} className="sm:col-span-2">
                      <Textarea id="reg-free-reason" rows={2} required value={freeReason} onChange={(e) => mark(setFreeReason)(e.target.value)} error={fieldError('free_reason')} />
                    </FormField>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="reg-level" label={t('students.level')} required error={fieldError('level_id')}>
                    <Select id="reg-level" value={levelId} onChange={(e) => mark(setLevelId)(e.target.value)}>
                      {levels.map((level) => <option key={level.id} value={level.id}>{level.code} - {level.name}</option>)}
                    </Select>
                  </FormField>
                  <FormField id="reg-section" label={`${t('students.section')} (${t('guardians.optional')})`} error={fieldError('section_id')}>
                    <Select id="reg-section" value={sectionId} onChange={(e) => mark(setSectionId)(e.target.value)}>
                      <option value="">{t('students.unassigned')}</option>
                      {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
                    </Select>
                  </FormField>
                  <FormField id="reg-session" label={t('students.session')} required error={fieldError('session_id')}>
                    <Select id="reg-session" value={sessionId} disabled={!hasRole('admin')} onChange={(e) => mark(setSessionId)(e.target.value)}>
                      {sessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}
                    </Select>
                  </FormField>
                  <FormField id="reg-juz" label={t('students.current_juz')} error={fieldError('current_juz')}>
                    <Input id="reg-juz" type="number" min="1" max="30" value={currentJuz} onChange={(e) => mark(setCurrentJuz)(e.target.value)} />
                  </FormField>
                  <FormField id="reg-kebele" label={t('students.kebele')} error={fieldError('kebele')}>
                    <Input id="reg-kebele" value={kebele} onChange={(e) => mark(setKebele)(e.target.value)} />
                  </FormField>
                  <FormField id="reg-place" label={t('students.specific_place')} error={fieldError('specific_place')}>
                    <Input id="reg-place" value={specificPlace} onChange={(e) => mark(setSpecificPlace)(e.target.value)} />
                  </FormField>
                  <FormField id="reg-home" label={t('students.home_number')} error={fieldError('home_number')}>
                    <Input id="reg-home" inputMode="tel" type="tel" value={studentHomeNumber} onChange={(e) => mark(setStudentHomeNumber)(e.target.value)} />
                  </FormField>
                  <FormField id="reg-custom" label={t('students.custom_reg_number')}>
                    <Input id="reg-custom" value={customRegNumber} onChange={(e) => mark(setCustomRegNumber)(e.target.value)} placeholder={t('students.custom_reg_placeholder')} className="font-mono" />
                  </FormField>
                </div>

                <label className="flex min-h-tap items-center gap-2 text-sm text-neutral-800">
                  <input
                    type="checkbox"
                    checked={isBoarding}
                    onChange={(e) => mark(setIsBoarding)(e.target.checked)}
                    className="h-5 w-5"
                  />
                  {t('students.boarding')}
                </label>

                <GuardianPicker />
                {!hasRole('reception') && (
                  <StudentPhotoField
                    entity="guardians"
                    photoData={newGuardianPhotoData}
                    setPhotoData={mark(setNewGuardianPhotoData)}
                    onError={setFormError}
                    label={t('guardians.photo')}
                    invalidMessage={t('guardians.photo_invalid')}
                    readErrorMessage={t('guardians.photo_read_error')}
                    canReadPhotos={canReadPhotos}
                  />
                )}
              </>
            )}
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 bg-white p-4">
            <Button type="button" variant="ghost" onClick={close}>{t('common.cancel')}</Button>
            {formStep === 2 && (
              <Button type="button" variant="secondary" onClick={() => goToStep(1)}>{t('students.back')}</Button>
            )}
            <Button type="submit" loading={isSubmitting}>
              {formStep === 1
                ? t('students.next')
                : duplicateWarning ? t('students.confirm_save_anyway') : t('students.register_student')}
            </Button>
          </div>
        </form>
      </Card>

      <Dialog
        open={confirmClose}
        title={t('students.discard_title')}
        description={t('students.discard_message')}
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          resetForm();
          setFieldErrors({});
          setIsRegisterOpen(false);
        }}
        tone="danger"
        confirmLabel={t('students.discard_confirm')}
      />
    </div>
  );
}
