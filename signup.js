const signupForm = document.getElementById('public-signup-form');
const signupStatus = document.getElementById('signup-status');
const signupSubmit = document.getElementById('signup-submit');

signupForm.addEventListener('submit', async event => {
  event.preventDefault();
  signupStatus.textContent = '';
  signupStatus.classList.remove('error');

  const supabase = window.getSupabaseClient();
  if (!supabase) {
    signupStatus.textContent = 'Sign up is temporarily unavailable. Please try again later.';
    signupStatus.classList.add('error');
    return;
  }

  signupSubmit.disabled = true;
  signupSubmit.textContent = 'Creating your group...';

  try {
    const { error } = await supabase.functions.invoke('public-director-signup', {
      body: {
        name: document.getElementById('signup-name').value.trim(),
        email: document.getElementById('signup-email').value.trim(),
        groupName: document.getElementById('signup-group').value.trim(),
        country: document.getElementById('signup-country').value.trim(),
        needGodNet: document.getElementById('signup-needgod').checked,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        website: signupForm.elements.website.value
      }
    });

    if (error) {
      const details = await error.context?.json?.().catch(() => null);
      throw new Error(details?.error || 'Unable to complete sign up. Check your details or contact the app administrator.');
    }

    signupForm.reset();
    signupStatus.textContent = 'Your group is ready. Check your email for a password setup link so you can sign in as director.';
    signupForm.hidden = true;
  } catch (error) {
    signupStatus.textContent = error.message || 'Unable to complete sign up. Please try again later.';
    signupStatus.classList.add('error');
    signupSubmit.disabled = false;
    signupSubmit.textContent = 'Sign Up';
  }
});
