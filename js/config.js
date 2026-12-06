// Connection to Krarim's Supabase project, where Rimbak lives in schema "rimbak" since 2026-12-06.
// Automater's own tables sit in schema public; the admin check is rimbak.is_admin().
// The publishable key is public by design: access is enforced by the row level security
// rules in supabase/schema.sql. Empty supabaseUrl runs the site in demo mode on this browser only.
export const config = {
  supabaseUrl: 'https://rdabjsryzearizqbafpu.supabase.co',
  supabaseAnonKey: 'sb_publishable_WUhWksp7U4qkCj6kh3yZUg_B6AED-Ee',
  // Rimbak's login domain: the edit page uses the Rimbak login, and only Rimbak's admin may edit.
  loginDomain: 'familiekalender.example',
  // Own storage key so this site never shares a login session with Rimbak on the same address.
  storageKey: 'automater-auth',
  bucket: 'automater',
};
