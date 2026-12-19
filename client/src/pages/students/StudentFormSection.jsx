import React from 'react';
import { useTranslation } from 'react-i18next';
import NameFields from './NameFields';
import { useStudentsPage } from './StudentsPageContext';
import StudentRegistrationWizard from './StudentRegistrationWizard';
import StudentEditForm from './StudentEditForm';
import StudentProfile from './StudentProfile';

export default function StudentFormSection() {
  return (
    <>
      <StudentRegistrationWizard />
      <StudentEditForm />
      <StudentProfile />
    </>
  );
}
