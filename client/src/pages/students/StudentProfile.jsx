import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, AlertTriangle, History, X } from 'lucide-react';
import { PhotoField, PrivatePhoto } from '../../components/PrivatePhoto';
import NameFields from './NameFields';
import { useStudentsPage } from './StudentsPageContext';

export default function StudentProfile() {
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
    </>
  );
}
