// Single guarded logger: it prints nothing in production builds.
export const logDevError = (...args) => {
  if (import.meta.env.DEV) {
    console.error(...args);
  }
};
