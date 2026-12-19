import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, AlertTriangle, History, X } from 'lucide-react';
import { PhotoField, PrivatePhoto } from '../../components/PrivatePhoto';
import NameFields from './NameFields';
import { useStudentsPage } from './StudentsPageContext';

export default function StudentRegistrationWizard() {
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
    </>
  );
}
