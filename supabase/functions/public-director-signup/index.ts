import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const passwordSetupRedirect = 'https://brenanarntz.github.io/Tracking-App/';

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Sign up is not configured.' }, 500);
  }

  let groupId = '';
  let directorId = '';
  let authUserId = '';
  let duplicateEmail = false;
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  try {
    const payload = await request.json();
    const name = typeof payload.name === 'string' ? payload.name.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const groupName = typeof payload.groupName === 'string' ? payload.groupName.trim() : '';
    const country = typeof payload.country === 'string' ? payload.country.trim() : '';
    const needGodNet = payload.needGodNet === true;
    const timezone = typeof payload.timezone === 'string' ? payload.timezone.trim() : 'UTC';
    const website = typeof payload.website === 'string' ? payload.website.trim() : '';

    if (website) return jsonResponse({ error: 'Unable to complete sign up.' }, 400);
    if (name.length < 2 || name.length > 100
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
      || groupName.length < 2 || groupName.length > 100
      || !country || country.length > 100) {
      return jsonResponse({ error: 'Enter a valid name, email, group name, and country.' }, 400);
    }

    try {
      new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    } catch {
      return jsonResponse({ error: 'The group timezone is invalid.' }, 400);
    }

    const { data: existingUsers, error: userLookupError } = await adminClient
      .from('users')
      .select('id')
      .ilike('email', email)
      .limit(1);
    if (userLookupError) throw new Error(userLookupError.message);
    if (existingUsers?.length) {
      return jsonResponse({ error: 'That email is already registered. Sign in or contact the app administrator.' }, 409);
    }

    const { data: existingGroup, error: groupLookupError } = await adminClient
      .from('groups')
      .select('id')
      .eq('name', groupName)
      .maybeSingle();
    if (groupLookupError) throw new Error(groupLookupError.message);
    if (existingGroup) {
      return jsonResponse({ error: 'A group with that name already exists. Contact the app administrator for help.' }, 409);
    }

    groupId = `group_${crypto.randomUUID().replace(/-/g, '')}`;
    directorId = `dir_${crypto.randomUUID().replace(/-/g, '')}`;

    const { error: groupInsertError } = await adminClient
      .from('groups')
      .insert({ id: groupId, name: groupName, timezone, country });
    if (groupInsertError) throw new Error(groupInsertError.message);

    const { data: defaultResources, error: defaultsError } = await adminClient
      .from('resources')
      .select('title, url, description, default_key')
      .eq('is_default', true)
      .not('default_key', 'is', null);
    if (defaultsError) throw new Error(defaultsError.message);

    const uniqueDefaults = new Map<string, NonNullable<typeof defaultResources>[number]>();
    (defaultResources || []).forEach(resource => {
      if (resource.default_key && !uniqueDefaults.has(resource.default_key)) {
        uniqueDefaults.set(resource.default_key, resource);
      }
    });
    const groupResources = Array.from(uniqueDefaults.values()).map(resource => ({
      id: `${resource.default_key}_${groupId}`,
      group_id: groupId,
      title: resource.title,
      url: resource.url,
      description: resource.description || '',
      is_default: true,
      default_key: resource.default_key
    }));
    if (groupResources.length) {
      const { error: resourceInsertError } = await adminClient.from('resources').insert(groupResources);
      if (resourceInsertError) throw new Error(resourceInsertError.message);
    }

    const temporaryPassword = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
    const { data: authData, error: authCreateError } = await adminClient.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true
    });
    if (authCreateError) {
      duplicateEmail = /already (?:been )?registered|already exists|email.*(?:registered|exists)|duplicate/i.test(authCreateError.message);
      throw new Error(authCreateError.message);
    }
    authUserId = authData.user.id;

    const { error: profileInsertError } = await adminClient
      .from('users')
      .insert({
        id: directorId,
        auth_user_id: authUserId,
        full_name: name,
        email,
        role: 'director',
        group_id: groupId
      });
    if (profileInsertError) throw new Error(profileInsertError.message);

    const { error: categoryInsertError } = await adminClient
      .from('admin_group_categories')
      .insert({ group_id: groupId, needgod_net: needGodNet });
    if (categoryInsertError) throw new Error(categoryInsertError.message);

    const mailClient = createClient(supabaseUrl, anonKey);
    const { error: emailError } = await mailClient.auth.resetPasswordForEmail(email, {
      redirectTo: passwordSetupRedirect
    });
    if (emailError) throw new Error(emailError.message);

    return jsonResponse({ ok: true });
  } catch (error) {
    const cleanupErrors: string[] = [];
    if (directorId) {
      const { error } = await adminClient.from('users').delete().eq('id', directorId);
      if (error) cleanupErrors.push(error.message);
    }
    if (groupId) {
      const { error } = await adminClient.from('groups').delete().eq('id', groupId);
      if (error) cleanupErrors.push(error.message);
    }
    if (authUserId) {
      const { error } = await adminClient.auth.admin.deleteUser(authUserId);
      if (error) cleanupErrors.push(error.message);
    }
    console.error('Public director signup failed:', error, cleanupErrors);
    if (duplicateEmail) {
      return jsonResponse({ error: 'That email is already registered. Sign in or contact the app administrator.' }, 409);
    }
    return jsonResponse({
      error: 'Unable to complete sign up. Check your details or contact the app administrator.'
    }, 500);
  }
});
