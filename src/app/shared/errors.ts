import { FirebaseError } from 'firebase/app';

// Converts Firebase authentication error codes into clear messages for users.
export function authError(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    if (error instanceof Error) {
      return error.message;
    }
    return 'Something went wrong. Try again.';
  }

  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'The email or password is incorrect.';
    case 'auth/email-already-in-use':
      return 'An account already exists for that email.';
    case 'auth/weak-password':
      return 'Use a password that meets the security requirements.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Could not connect to Firebase. Check your connection and try again.';
    default:
      return 'Authentication is unavailable. Check your Firebase setup and try again.';
  }
}

// Returns a safe error message when saving or deleting a Firestore record fails.
export function writeError(error: unknown, fallback: string): string {
  if (error instanceof Error && !(error instanceof FirebaseError)) {
    return error.message;
  }
  return fallback;
}
