// Shared security constants.
// bcrypt stores its cost inside each hash, so raising this does not break
// existing password hashes; they are verified with their original cost.
const BCRYPT_SALT_ROUNDS = 12;

module.exports = {
  BCRYPT_SALT_ROUNDS,
};
