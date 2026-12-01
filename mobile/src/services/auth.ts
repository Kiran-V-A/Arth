import * as SecureStore from 'expo-secure-store';

export interface AuthSession {
  userId: string;
  phone: string;
  token: string;
  provider: 'mock' | 'firebase';
}

export interface AuthProvider {
  readonly name: 'mock' | 'firebase';
  sendOtp(phone: string): Promise<{ verificationId: string }>;
  verifyOtp(verificationId: string, otp: string, phone: string): Promise<AuthSession>;
  signOut(): Promise<void>;
}

const AUTH_TOKEN_KEY = 'arthsaathi_auth_token_v1';

/**
 * Default offline-friendly MockAuthProvider.
 * Accepts any 10-digit Indian mobile number and OTP "123456".
 */
export class MockAuthProvider implements AuthProvider {
  readonly name = 'mock' as const;

  async sendOtp(phone: string): Promise<{ verificationId: string }> {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      throw new Error('INVALID_PHONE');
    }
    return { verificationId: `mock_verif_${cleaned}` };
  }

  async verifyOtp(verificationId: string, otp: string, phone: string): Promise<AuthSession> {
    if (otp.trim() !== '123456') {
      throw new Error('INVALID_OTP');
    }
    const cleaned = phone.replace(/\D/g, '');
    const session: AuthSession = {
      userId: `user_${cleaned}`,
      phone: cleaned,
      token: `mock_jwt_${cleaned}_${Date.now()}`,
      provider: 'mock',
    };
    try {
      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, session.token);
    } catch {
      // ignore in test env
    }
    return session;
  }

  async signOut(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    } catch {
      // ignore
    }
  }
}

/**
 * Optional FirebaseAuthProvider (requires @react-native-firebase/auth + Expo Dev Build).
 * Not enabled by default so the MVP runs out-of-the-box in Expo Go.
 * To enable in a native build:
 *   1. npx expo install @react-native-firebase/app @react-native-firebase/auth
 *   2. Add google-services.json and set EXPO_PUBLIC_USE_MOCKS=false
 */
export class FirebaseAuthProvider implements AuthProvider {
  readonly name = 'firebase' as const;

  async sendOtp(_phone: string): Promise<{ verificationId: string }> {
    throw new Error(
      'FirebaseAuthProvider requires @react-native-firebase/auth in an Expo Dev Build. Set EXPO_PUBLIC_USE_MOCKS=true to use MockAuthProvider.',
    );
  }

  async verifyOtp(_verificationId: string, _otp: string, _phone: string): Promise<AuthSession> {
    throw new Error('FirebaseAuthProvider requires an Expo Dev Build.');
  }

  async signOut(): Promise<void> {
    // no-op when unconfigured
  }
}

export function getAuthProvider(): AuthProvider {
  const useMocks = process.env.EXPO_PUBLIC_USE_MOCKS !== 'false';
  return useMocks ? new MockAuthProvider() : new FirebaseAuthProvider();
}

export async function getStoredAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}
