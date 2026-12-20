async function logout() {
  if (loggingOut) return;

  setLoggingOut(true);

  const { error } = await bankSupabase.auth.signOut();

  if (error) {
    alert('Logout হয়নি: ' + error.message);
    setLoggingOut(false);
    return;
  }

  window.location.replace('/dashboard');
}
