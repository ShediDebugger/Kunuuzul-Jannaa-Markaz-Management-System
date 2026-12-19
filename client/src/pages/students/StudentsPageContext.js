import { createContext, useContext } from 'react';

/** Shared state and handlers of the Students page. */
export const StudentsPageContext = createContext(null);

/**
 * @returns {object} everything exported by the Students page container
 */
export const useStudentsPage = () => {
  const context = useContext(StudentsPageContext);
  if (!context) {
    throw new Error('useStudentsPage must be used within StudentsPage');
  }
  return context;
};
