// --- CONFIGURATION ---
// Ideally, put these in a .env file, but for now we can paste them here
import { createClient } from '@supabase/supabase-js';
const SUPABASE_URL = 'https://eiybsseelbexlltemjjq.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpeWJzc2VlbGJleGxsdGVtampxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0OTMzMDEsImV4cCI6MjA4NDA2OTMwMX0.pVfq3mbRwW5VqgCCb2BmZKlQ-bJ1sXnc4_GSNEWdAqU';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);