import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Joins class names and resolves conflicting Tailwind utilities.
 * @param {...(string|false|null|undefined|object)} inputs
 * @returns {string}
 */
export const cn = (...inputs) => twMerge(clsx(inputs));
