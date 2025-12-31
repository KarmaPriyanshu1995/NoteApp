import { supabase } from './supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_SESSION_KEY = '@user_session';

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  message?: string;
}

export const storeUserSession = async (user: User): Promise<void> => {
  try {
    await AsyncStorage.setItem(USER_SESSION_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Error storing user session:', error);
  }
};

export const getUserSession = async (): Promise<User | null> => {
  try {
    const sessionData = await AsyncStorage.getItem(USER_SESSION_KEY);
    if (sessionData) {
      return JSON.parse(sessionData);
    }
    return null;
  } catch (error) {
    console.error('Error getting user session:', error);
    return null;
  }
};

export const clearUserSession = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(USER_SESSION_KEY);
  } catch (error) {
    console.error('Error clearing user session:', error);
  }
};


export const signupUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const { data, error } = await supabase.rpc('signup_user', {
      p_user_email: email.trim(),
      p_user_password: password,
    });

    if (error) {
      console.error('Signup error:', error);
      
      if (error.message.includes('Could not find the function') || 
          error.message.includes('schema cache') ||
          error.message.includes('does not exist')) {
        return {
          success: false,
          message: 'Database functions not set up. Please run supabase_custom_auth_setup.sql in Supabase SQL Editor.',
        };
      }
      
      return {
        success: false,
        message: error.message || 'Failed to create account',
      };
    }

    if (data && data.length > 0) {
      const result = data[0];
      if (result.success) {
        const user: User = {
          id: result.user_id,
          email: result.user_email,
        };
        await storeUserSession(user);
        return {
          success: true,
          user,
          message: result.message,
        };
      } else {
        return {
          success: false,
          message: result.message || 'Failed to create account',
        };
      }
    }

    return {
      success: false,
      message: 'Unexpected error during signup',
    };
  } catch (error: any) {
    console.error('Signup exception:', error);
    return {
      success: false,
      message: error.message || 'An unexpected error occurred',
    };
  }
};

export const loginUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const { data, error } = await supabase.rpc('login_user', {
      p_user_email: email.trim(),
      p_user_password: password,
    });

    if (error) {
      console.error('Login error:', error);
      
      if (error.message.includes('Could not find the function') || 
          error.message.includes('schema cache') ||
          error.message.includes('does not exist')) {
        return {
          success: false,
          message: 'Database functions not set up. Please run supabase_custom_auth_setup.sql in Supabase SQL Editor.',
        };
      }
      
      return {
        success: false,
        message: error.message || 'Failed to login',
      };
    }

    if (data && data.length > 0) {
      const result = data[0];
      if (result.success) {
        const user: User = {
          id: result.user_id,
          email: result.user_email,
        };
        await storeUserSession(user);
        return {
          success: true,
          user,
          message: result.message,
        };
      } else {
        return {
          success: false,
          message: result.message || 'Invalid email or password',
        };
      }
    }

    return {
      success: false,
      message: 'Invalid email or password',
    };
  } catch (error: any) {
    console.error('Login exception:', error);
    return {
      success: false,
      message: error.message || 'An unexpected error occurred',
    };
  }
};

export const logoutUser = async (): Promise<void> => {
  await clearUserSession();
};

export const getCurrentUser = async (): Promise<User | null> => {
  return await getUserSession();
};

