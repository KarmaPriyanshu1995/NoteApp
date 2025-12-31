import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://qftmhlcwjqqmpstvmmbw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmdG1obGN3anFxbXBzdHZtbWJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwNDcwODEsImV4cCI6MjA4MjYyMzA4MX0.bpchmJHZv8bsFFd66BMSICSWX4nubFarqEMFJ82Ydsw';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});



