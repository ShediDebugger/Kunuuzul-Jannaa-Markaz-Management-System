import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, AlertTriangle, History, X } from 'lucide-react';
import { PhotoField, PrivatePhoto } from '../../components/PrivatePhoto';
import NameFields from './NameFields';
import { useStudentsPage } from './StudentsPageContext';

export default function StudentEditForm() {
  const { t } = useTranslation();
  const {
    isRegisterOpen, setIsRegisterOpen, isEditOpen, setIsEditOpen,
    isProfileOpen, setIsProfileOpen, selectedStudent,
    formId, firstName, middleName, lastName, sex, setSex, dob, setDob,
    setFirstName, setMiddleName, setLastName,
    levelId, setLevelId, sectionId, setSectionId, sessionId, setSessionId,
    originalSessionId, sessionChangeReason, setSessionChangeReason,
    isBoarding, setIsBoarding, supportType, setSupportType,
    guardianId, setGuardianId, newGuardianFirstName, newGuardianMiddleName,
    newGuardianLastName, newGuardianPhone, newGuardianHomeNumber, newGuardianPhotoData,
    studentHomeNumber, setStudentHomeNumber, studentPhotoData, setStudentPhotoData,
    studentPhotoUrl, isNewGuardian, setIsNewGuardian, kebele, setKebele,
    specificPlace, setSpecificPlace, currentJuz, setCurrentJuz,
    customRegNumber, formError, setFormError, duplicateWarning, isSubmitting,
    formStep, goToStep, paymentType, setPaymentType, freeReason, setFreeReason,
    handleRegisterSubmit, handleUpdateStudent, handleScheduleSessionChange,
    sections, sessions, guardians, selectedRegistrationGuardian,
    hasRole, formatDateWithPref, fullName,
  } = useStudentsPage();
  return (
    <>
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
    </>
  );
}
