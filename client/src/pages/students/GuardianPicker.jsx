import React, { useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { useStudentsPage } from './StudentsPageContext';

/**
 * Guardian find-or-create. `findByPhone` is only called for roles the backend
 * allows to read guardians (admin and reception).
 */
export default function GuardianPicker() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const {
    canReadGuardians, guardians, guardianId, setGuardianId, isNewGuardian, setIsNewGuardian,
    newGuardianPhone, newGuardianFirstName, newGuardianMiddleName, newGuardianLastName,
    newGuardianHomeNumber, setNewGuardianPhone, setNewGuardianFirstName,
    setNewGuardianMiddleName, setNewGuardianLastName, setNewGuardianHomeNumber,
    selectedRegistrationGuardian,
  } = useStudentsPage();
  const [phoneSearch, setPhoneSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState([]);

  const searchByPhone = async () => {
    if (!canReadGuardians || !phoneSearch.trim()) return;
    setSearching(true);
    try {
      const res = await api.guardians.findByPhone(phoneSearch.trim());
      const found = Array.isArray(res.data) ? res.data : res.data?.guardians || [];
      setMatches(found);
      if (found.length === 1) setGuardianId(String(found[0].id));
      if (!found.length) showToast(t('students.guardian_not_found'), 'info');
    } catch (error) {
      showToast(error.message || t('students.guardian_search_error'), 'error');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-neutral-800">{t('students.guardian_section')}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsNewGuardian(!isNewGuardian)}
        >
          {isNewGuardian ? t('students.select_existing_guardian') : t('students.new_guardian')}
        </Button>
      </div>

      {!isNewGuardian && canReadGuardians && (
        <>
          <FormField id="guardian-phone-search" label={t('students.guardian_phone_search')}>
            <div className="flex gap-2">
              <Input
                inputMode="tel"
                type="tel"
                id="guardian-phone-search"
                value={phoneSearch}
                onChange={(event) => setPhoneSearch(event.target.value)}
                placeholder="+251911..."
              />
              <Button type="button" variant="secondary" size="sm" loading={searching} onClick={searchByPhone}>
                <Search aria-hidden="true" className="h-4 w-4" />
                {t('common.search')}
              </Button>
            </div>
          </FormField>
          {matches.length > 0 && (
            <ul className="space-y-2">
              {matches.map((guardian) => (
                <li key={guardian.id}>
                  <button
                    type="button"
                    onClick={() => setGuardianId(String(guardian.id))}
                    className={`w-full min-h-tap rounded-control border p-2 text-start text-sm ${
                      String(guardian.id) === String(guardianId)
                        ? 'border-brand-700 bg-brand-50 text-brand-900'
                        : 'border-neutral-200 bg-white text-neutral-800'
                    }`}
                  >
                    {guardian.full_name} ({guardian.primary_phone})
                  </button>
                </li>
              ))}
            </ul>
          )}
          <FormField id="guardian-select" label={t('students.guardian')}>
            <select
              id="guardian-select"
              value={guardianId}
              onChange={(event) => setGuardianId(event.target.value)}
              required
              className="min-h-tap w-full rounded-control border border-neutral-500 bg-white px-3 text-base"
            >
              <option value="">{t('students.select_existing_guardian')}</option>
              {guardians.map((guardian) => (
                <option key={guardian.id} value={guardian.id}>
                  {guardian.full_name} ({guardian.primary_phone})
                </option>
              ))}
            </select>
          </FormField>
          {selectedRegistrationGuardian && (
            <p className="rounded-control bg-success-soft p-3 text-sm text-success-strong">
              {selectedRegistrationGuardian.full_name} · {selectedRegistrationGuardian.primary_phone}
              {' · '}
              {t('students.guardian_linked_student_count', { count: selectedRegistrationGuardian.student_count })}
            </p>
          )}
        </>
      )}

      {isNewGuardian && (
        <div className="space-y-2 rounded-card border border-neutral-200 bg-neutral-50 p-3">
          <p className="text-sm text-neutral-600">{t('students.guardian_reuse_note')}</p>
          <FormField id="new-guardian-first" label={t('guardians.first_name')} required>
            <Input id="new-guardian-first" value={newGuardianFirstName} onChange={(e) => setNewGuardianFirstName(e.target.value)} required />
          </FormField>
          <FormField id="new-guardian-middle" label={t('guardians.middle_name')}>
            <Input id="new-guardian-middle" value={newGuardianMiddleName} onChange={(e) => setNewGuardianMiddleName(e.target.value)} />
          </FormField>
          <FormField id="new-guardian-last" label={t('guardians.last_name')}>
            <Input id="new-guardian-last" value={newGuardianLastName} onChange={(e) => setNewGuardianLastName(e.target.value)} />
          </FormField>
          <FormField id="new-guardian-phone" label={t('guardians.primary_phone')} required>
            <Input id="new-guardian-phone" inputMode="tel" type="tel" value={newGuardianPhone} onChange={(e) => setNewGuardianPhone(e.target.value)} required />
          </FormField>
          <FormField id="new-guardian-home" label={t('guardians.home_number')}>
            <Input id="new-guardian-home" inputMode="tel" type="tel" value={newGuardianHomeNumber} onChange={(e) => setNewGuardianHomeNumber(e.target.value)} />
          </FormField>
        </div>
      )}
    </div>
  );
}
