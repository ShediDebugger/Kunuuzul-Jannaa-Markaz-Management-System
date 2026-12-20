import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import DatePicker from '../../components/ui/DatePicker';
import Dialog from '../../components/ui/Dialog';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { useToast } from '../../components/ui/Toast';
import { useStudentsPage } from './StudentsPageContext';
import GuardianPicker from './GuardianPicker';
import SessionChangeSection from './SessionChangeSection';
import StudentPhotoField from './StudentPhotoField';

/** Edit form: read-only registration number, design-system fields, unchanged handlers. */
export default function StudentEditForm() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const {
    isEditOpen, setIsEditOpen, formId, customRegNumber, isSubmitting,
    firstName, middleName, lastName, setFirstName, setMiddleName, setLastName,
    sex, setSex, dob, setDob, dobIsEstimated, setDobIsEstimated, levelId, setLevelId, sectionId, setSectionId,
    sessionId, setSessionId, currentJuz, setCurrentJuz, isBoarding, setIsBoarding,
    kebele, setKebele, specificPlace, setSpecificPlace, studentHomeNumber, setStudentHomeNumber,
    studentPhotoData, setStudentPhotoData, studentPhotoUrl, canReadPhotos,
    levels, sections, sessions, formError, fieldErrors, setFormError, setFieldErrors,
    handleUpdateStudent, resetForm,
  } = useStudentsPage();
  const [confirmClose, setConfirmClose] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!isEditOpen) { setDirty(false); return undefined; }
    const beforeUnload = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [isEditOpen, dirty]);

  useEffect(() => {
    if (formError && !Object.keys(fieldErrors).length) showToast(formError, 'error');
  }, [formError, fieldErrors, showToast]);

  if (!isEditOpen) return null;

  const close = () => {
    if (dirty) setConfirmClose(true);
    else { resetForm(); setIsEditOpen(false); }
  };
  const mark = (setter) => (value) => { setDirty(true); setter(value); };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4">
      <Card className="flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-b-none sm:rounded-card">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 p-4">
          <div className="text-start">
            <h2 className="text-xl font-semibold text-neutral-900">{t('students.edit_student')}</h2>
            <p className="font-mono text-sm text-neutral-600">{customRegNumber}</p>
          </div>
          <Button variant="ghost" size="sm" aria-label={t('common.close')} onClick={close}>
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        </div>

        <form onSubmit={handleUpdateStudent} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField id="edit-first" label={t('students.first_name')} required error={fieldErrors.first_name}>
                <Input id="edit-first" value={firstName} onChange={(e) => mark(setFirstName)(e.target.value)} required />
              </FormField>
              <FormField id="edit-middle" label={t('students.middle_name')} error={fieldErrors.middle_name}>
                <Input id="edit-middle" value={middleName} onChange={(e) => mark(setMiddleName)(e.target.value)} />
              </FormField>
              <FormField id="edit-last" label={t('students.last_name')} error={fieldErrors.last_name}>
                <Input id="edit-last" value={lastName} onChange={(e) => mark(setLastName)(e.target.value)} />
              </FormField>
            </div>

            <StudentPhotoField
              entity="students"
              id={formId}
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
              <FormField id="edit-sex" label={t('students.sex')} required error={fieldErrors.sex}>
                <Select id="edit-sex" value={sex} onChange={(e) => mark(setSex)(e.target.value)}>
                  <option value="male">{t('common.male')}</option>
                  <option value="female">{t('common.female')}</option>
                </Select>
              </FormField>
              <FormField id="edit-dob" label={t('students.dob')} required error={fieldErrors.date_of_birth}>
                <DatePicker id="edit-dob" value={dob} onChange={mark(setDob)} onEstimatedChange={setDobIsEstimated} required />
              </FormField>
              <FormField id="edit-level" label={t('students.level')} required error={fieldErrors.level_id}>
                <Select id="edit-level" value={levelId} onChange={(e) => mark(setLevelId)(e.target.value)}>
                  {levels.map((level) => <option key={level.id} value={level.id}>{level.code} - {level.name}</option>)}
                </Select>
              </FormField>
              <FormField id="edit-section" label={`${t('students.section')} (${t('guardians.optional')})`} error={fieldErrors.section_id}>
                <Select id="edit-section" value={sectionId} onChange={(e) => mark(setSectionId)(e.target.value)}>
                  <option value="">{t('students.unassigned')}</option>
                  {sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}
                </Select>
              </FormField>
              <FormField id="edit-session" label={t('students.session')} required error={fieldErrors.session_id}>
                <Select id="edit-session" value={sessionId} onChange={(e) => mark(setSessionId)(e.target.value)}>
                  {sessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}
                </Select>
              </FormField>
              <FormField id="edit-juz" label={t('students.current_juz')} error={fieldErrors.current_juz}>
                <Input id="edit-juz" type="number" min="1" max="30" value={currentJuz} onChange={(e) => mark(setCurrentJuz)(e.target.value)} />
              </FormField>
              <FormField id="edit-kebele" label={t('students.kebele')} error={fieldErrors.kebele}>
                <Input id="edit-kebele" value={kebele} onChange={(e) => mark(setKebele)(e.target.value)} />
              </FormField>
              <FormField id="edit-place" label={t('students.specific_place')} error={fieldErrors.specific_place}>
                <Input id="edit-place" value={specificPlace} onChange={(e) => mark(setSpecificPlace)(e.target.value)} />
              </FormField>
              <FormField id="edit-home" label={t('students.home_number')} error={fieldErrors.home_number}>
                <Input id="edit-home" inputMode="tel" type="tel" value={studentHomeNumber} onChange={(e) => mark(setStudentHomeNumber)(e.target.value)} />
              </FormField>
            </div>

            <label className="flex min-h-tap items-center gap-2 text-sm text-neutral-800">
              <input type="checkbox" checked={isBoarding} onChange={(e) => mark(setIsBoarding)(e.target.checked)} className="h-5 w-5" />
              {t('students.boarding')}
            </label>

            <GuardianPicker />
            <SessionChangeSection />
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 bg-white p-4">
            <Button type="button" variant="ghost" onClick={close}>{t('common.cancel')}</Button>
            <Button type="submit" loading={isSubmitting}>{t('common.save')}</Button>
          </div>
        </form>
      </Card>

      <Dialog
        open={confirmClose}
        title={t('students.discard_title')}
        description={t('students.discard_message')}
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => { setConfirmClose(false); resetForm(); setFieldErrors({}); setIsEditOpen(false); }}
        tone="danger"
        confirmLabel={t('students.discard_confirm')}
      />
    </div>
  );
}
