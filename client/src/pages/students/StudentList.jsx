import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Edit, Eye, Power, User, XCircle } from 'lucide-react';
import { PrivatePhoto } from '../../components/PrivatePhoto';
import { useStudentsPage } from './StudentsPageContext';

export default function StudentList() {
  const { t } = useTranslation();
  const {
    students, loading, error, activeTab, hasRole,
    handleOpenProfile, handleReviewRegistration, handleOpenEdit, handleToggleStatus,
  } = useStudentsPage();

  return (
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
  );
}
