// Connection to Krarim's Supabase project, where Rimbak lives in schema "rimbak" since 2026-12-06.
// Automater's own tables sit in schema public; admins are listed in public.automat_admins
// (checked by public.automat_is_admin()) and log in with an Onterra account, not a Rimbak one.
// The publishable key is public by design: access is enforced by the row level security
// rules in supabase/schema.sql. Empty supabaseUrl runs the site in demo mode on this browser only.
export const config = {
  supabaseUrl: 'https://rdabjsryzearizqbafpu.supabase.co',
  supabaseAnonKey: 'sb_publishable_WUhWksp7U4qkCj6kh3yZUg_B6AED-Ee',
  // Onterra accounts: the edit page logs in as name@onterra.example; only accounts in automat_admins may edit.
  loginDomain: 'onterra.example',
  // Own storage key so this site never shares a login session with Rimbak on the same address.
  storageKey: 'automater-auth',
  bucket: 'automater',
};
