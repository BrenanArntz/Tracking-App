--
-- PostgreSQL database dump
--

\restrict 7pLXXi5VFdgptbWABWTfA2GTye9LJC4EGIJQXXzwlocTVAdkJkmPqiL1T5Mg5ch

-- Dumped from database version 17.11
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

DROP EVENT TRIGGER IF EXISTS pgrst_drop_watch;
DROP EVENT TRIGGER IF EXISTS pgrst_ddl_watch;
DROP EVENT TRIGGER IF EXISTS issue_pg_net_access;
DROP EVENT TRIGGER IF EXISTS issue_pg_graphql_access;
DROP EVENT TRIGGER IF EXISTS issue_pg_cron_access;
DROP EVENT TRIGGER IF EXISTS issue_graphql_placeholder;
DROP PUBLICATION IF EXISTS supabase_realtime;
DROP POLICY IF EXISTS "Public storage read for team_photos" ON storage.objects;
DROP POLICY IF EXISTS "Public storage read for chat_photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload for team_photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload for chat_photos" ON storage.objects;
DROP POLICY IF EXISTS users_update_own_profile ON public.users;
DROP POLICY IF EXISTS users_update_for_owner_or_leader ON public.users;
DROP POLICY IF EXISTS users_select_own_profile ON public.users;
DROP POLICY IF EXISTS users_select_for_group ON public.users;
DROP POLICY IF EXISTS users_insert_for_leader ON public.users;
DROP POLICY IF EXISTS users_delete_for_leader ON public.users;
DROP POLICY IF EXISTS team_photos_update_for_owner_or_leader ON public.team_photos;
DROP POLICY IF EXISTS team_photos_select_for_group ON public.team_photos;
DROP POLICY IF EXISTS team_photos_insert_for_owner_or_leader ON public.team_photos;
DROP POLICY IF EXISTS team_photos_delete_for_owner_or_leader ON public.team_photos;
DROP POLICY IF EXISTS resources_update_for_leader ON public.resources;
DROP POLICY IF EXISTS resources_select_for_group ON public.resources;
DROP POLICY IF EXISTS resources_insert_for_leader ON public.resources;
DROP POLICY IF EXISTS resources_delete_for_leader ON public.resources;
DROP POLICY IF EXISTS groups_update_for_leader ON public.groups;
DROP POLICY IF EXISTS groups_select_for_member ON public.groups;
DROP POLICY IF EXISTS groups_insert_for_leader ON public.groups;
DROP POLICY IF EXISTS groups_delete_for_super_admin ON public.groups;
DROP POLICY IF EXISTS events_update_for_leader ON public.events;
DROP POLICY IF EXISTS events_select_for_group ON public.events;
DROP POLICY IF EXISTS events_insert_for_leader ON public.events;
DROP POLICY IF EXISTS events_delete_for_leader ON public.events;
DROP POLICY IF EXISTS event_rsvps_update_for_member ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_select_for_group ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_insert_for_member ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_delete_for_member ON public.event_rsvps;
DROP POLICY IF EXISTS chat_reactions_select_for_visible_chats ON public.chat_reactions;
DROP POLICY IF EXISTS chat_reactions_insert_for_visible_chats ON public.chat_reactions;
DROP POLICY IF EXISTS chat_reactions_delete_own_for_visible_chats ON public.chat_reactions;
DROP POLICY IF EXISTS chat_logs_update_for_owner_or_leader ON public.chat_logs;
DROP POLICY IF EXISTS chat_logs_select_for_group ON public.chat_logs;
DROP POLICY IF EXISTS chat_logs_insert_for_group ON public.chat_logs;
DROP POLICY IF EXISTS chat_logs_delete_for_owner_or_leader ON public.chat_logs;
DROP POLICY IF EXISTS admin_group_categories_update_for_super_admin ON public.admin_group_categories;
DROP POLICY IF EXISTS admin_group_categories_select_for_super_admin ON public.admin_group_categories;
DROP POLICY IF EXISTS admin_group_categories_insert_for_super_admin ON public.admin_group_categories;
DROP POLICY IF EXISTS admin_group_categories_delete_for_super_admin ON public.admin_group_categories;
ALTER TABLE IF EXISTS ONLY storage.vector_indexes DROP CONSTRAINT IF EXISTS vector_indexes_bucket_id_fkey;
ALTER TABLE IF EXISTS ONLY storage.s3_multipart_uploads_parts DROP CONSTRAINT IF EXISTS s3_multipart_uploads_parts_upload_id_fkey;
ALTER TABLE IF EXISTS ONLY storage.s3_multipart_uploads_parts DROP CONSTRAINT IF EXISTS s3_multipart_uploads_parts_bucket_id_fkey;
ALTER TABLE IF EXISTS ONLY storage.s3_multipart_uploads DROP CONSTRAINT IF EXISTS s3_multipart_uploads_bucket_id_fkey;
ALTER TABLE IF EXISTS ONLY storage.objects DROP CONSTRAINT IF EXISTS "objects_bucketId_fkey";
ALTER TABLE IF EXISTS ONLY storage.bucket_lifecycle_states DROP CONSTRAINT IF EXISTS bucket_lifecycle_states_bucket_id_fkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_group_id_fkey;
ALTER TABLE IF EXISTS ONLY public.team_photos DROP CONSTRAINT IF EXISTS team_photos_group_id_fkey;
ALTER TABLE IF EXISTS ONLY public.team_photos DROP CONSTRAINT IF EXISTS team_photos_author_id_fkey;
ALTER TABLE IF EXISTS ONLY public.resources DROP CONSTRAINT IF EXISTS resources_group_id_fkey;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS events_group_id_fkey;
ALTER TABLE IF EXISTS ONLY public.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_event_id_fkey;
ALTER TABLE IF EXISTS ONLY public.chat_reactions DROP CONSTRAINT IF EXISTS chat_reactions_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.chat_reactions DROP CONSTRAINT IF EXISTS chat_reactions_chat_id_fkey;
ALTER TABLE IF EXISTS ONLY public.chat_logs DROP CONSTRAINT IF EXISTS chat_logs_group_id_fkey;
ALTER TABLE IF EXISTS ONLY public.chat_logs DROP CONSTRAINT IF EXISTS chat_logs_author_id_fkey;
ALTER TABLE IF EXISTS ONLY public.admin_group_categories DROP CONSTRAINT IF EXISTS admin_group_categories_group_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.webauthn_credentials DROP CONSTRAINT IF EXISTS webauthn_credentials_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.webauthn_challenges DROP CONSTRAINT IF EXISTS webauthn_challenges_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.sso_domains DROP CONSTRAINT IF EXISTS sso_domains_sso_provider_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.sessions DROP CONSTRAINT IF EXISTS sessions_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.sessions DROP CONSTRAINT IF EXISTS sessions_oauth_client_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.scim_users DROP CONSTRAINT IF EXISTS scim_users_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.scim_users DROP CONSTRAINT IF EXISTS scim_users_sso_provider_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.scim_tokens DROP CONSTRAINT IF EXISTS scim_tokens_sso_provider_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.saml_relay_states DROP CONSTRAINT IF EXISTS saml_relay_states_sso_provider_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.saml_relay_states DROP CONSTRAINT IF EXISTS saml_relay_states_flow_state_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.saml_providers DROP CONSTRAINT IF EXISTS saml_providers_sso_provider_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.refresh_tokens DROP CONSTRAINT IF EXISTS refresh_tokens_session_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.one_time_tokens DROP CONSTRAINT IF EXISTS one_time_tokens_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_consents DROP CONSTRAINT IF EXISTS oauth_consents_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_consents DROP CONSTRAINT IF EXISTS oauth_consents_client_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_authorizations DROP CONSTRAINT IF EXISTS oauth_authorizations_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_authorizations DROP CONSTRAINT IF EXISTS oauth_authorizations_client_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_codes DROP CONSTRAINT IF EXISTS mfa_recovery_codes_mfa_recovery_code_set_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_code_sets DROP CONSTRAINT IF EXISTS mfa_recovery_code_sets_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_code_sets DROP CONSTRAINT IF EXISTS mfa_recovery_code_sets_mfa_factor_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_factors DROP CONSTRAINT IF EXISTS mfa_factors_user_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_challenges DROP CONSTRAINT IF EXISTS mfa_challenges_auth_factor_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_amr_claims DROP CONSTRAINT IF EXISTS mfa_amr_claims_session_id_fkey;
ALTER TABLE IF EXISTS ONLY auth.identities DROP CONSTRAINT IF EXISTS identities_user_id_fkey;
DROP TRIGGER IF EXISTS wake_lifecycle_on_versioning_enable ON storage.buckets;
DROP TRIGGER IF EXISTS wake_lifecycle_on_policy_write ON storage.buckets;
DROP TRIGGER IF EXISTS update_objects_updated_at ON storage.objects;
DROP TRIGGER IF EXISTS protect_objects_delete ON storage.objects;
DROP TRIGGER IF EXISTS protect_buckets_delete ON storage.buckets;
DROP TRIGGER IF EXISTS protect_bucket_control_update_role ON storage.buckets;
DROP TRIGGER IF EXISTS protect_bucket_control_update ON storage.buckets;
DROP TRIGGER IF EXISTS protect_bucket_control_insert ON storage.buckets;
DROP TRIGGER IF EXISTS protect_active_lifecycle_states ON storage.buckets;
DROP TRIGGER IF EXISTS enforce_versioning_status_transition ON storage.buckets;
DROP TRIGGER IF EXISTS enforce_bucket_name_length_trigger ON storage.buckets;
DROP TRIGGER IF EXISTS tr_check_filters ON realtime.subscription;
DROP INDEX IF EXISTS storage.vector_indexes_name_bucket_id_idx;
DROP INDEX IF EXISTS storage.objects_bucket_id_name_version_key;
DROP INDEX IF EXISTS storage.objects_archived_order_uq;
DROP INDEX IF EXISTS storage.objects_archived_due_idx;
DROP INDEX IF EXISTS storage.name_prefix_search;
DROP INDEX IF EXISTS storage.lifecycle_abandoned_artifacts_attempted_at_idx;
DROP INDEX IF EXISTS storage.idx_objects_null_version;
DROP INDEX IF EXISTS storage.idx_objects_delete_markers;
DROP INDEX IF EXISTS storage.idx_objects_current_version;
DROP INDEX IF EXISTS storage.idx_objects_bucket_id_name_lower;
DROP INDEX IF EXISTS storage.idx_objects_bucket_id_name;
DROP INDEX IF EXISTS storage.idx_multipart_uploads_parts_upload_part;
DROP INDEX IF EXISTS storage.idx_multipart_uploads_list;
DROP INDEX IF EXISTS storage.buckets_analytics_unique_name_idx;
DROP INDEX IF EXISTS storage.bucket_lifecycle_states_due_idx;
DROP INDEX IF EXISTS storage.bname;
DROP INDEX IF EXISTS realtime.subscription_subscription_id_entity_filters_hash_key;
DROP INDEX IF EXISTS realtime.messages_replay_index;
DROP INDEX IF EXISTS realtime.ix_realtime_subscription_entity;
DROP INDEX IF EXISTS auth.webauthn_credentials_user_id_idx;
DROP INDEX IF EXISTS auth.webauthn_credentials_credential_id_key;
DROP INDEX IF EXISTS auth.webauthn_challenges_user_id_idx;
DROP INDEX IF EXISTS auth.webauthn_challenges_expires_at_idx;
DROP INDEX IF EXISTS auth.users_is_anonymous_idx;
DROP INDEX IF EXISTS auth.users_instance_id_idx;
DROP INDEX IF EXISTS auth.users_instance_id_email_idx;
DROP INDEX IF EXISTS auth.users_email_partial_key;
DROP INDEX IF EXISTS auth.user_id_created_at_idx;
DROP INDEX IF EXISTS auth.unique_phone_factor_per_user;
DROP INDEX IF EXISTS auth.sso_providers_resource_id_pattern_idx;
DROP INDEX IF EXISTS auth.sso_providers_resource_id_idx;
DROP INDEX IF EXISTS auth.sso_domains_sso_provider_id_idx;
DROP INDEX IF EXISTS auth.sso_domains_domain_idx;
DROP INDEX IF EXISTS auth.sessions_user_id_idx;
DROP INDEX IF EXISTS auth.sessions_oauth_client_id_idx;
DROP INDEX IF EXISTS auth.sessions_not_after_idx;
DROP INDEX IF EXISTS auth.scim_users_user_name_key;
DROP INDEX IF EXISTS auth.scim_users_user_name_idx;
DROP INDEX IF EXISTS auth.scim_users_user_id_idx;
DROP INDEX IF EXISTS auth.scim_users_updated_at_idx;
DROP INDEX IF EXISTS auth.scim_users_sso_provider_id_idx;
DROP INDEX IF EXISTS auth.scim_users_id_idx;
DROP INDEX IF EXISTS auth.scim_users_external_id_key;
DROP INDEX IF EXISTS auth.scim_users_deleted_at_idx;
DROP INDEX IF EXISTS auth.scim_users_created_at_idx;
DROP INDEX IF EXISTS auth.scim_tokens_token_hash_key;
DROP INDEX IF EXISTS auth.scim_tokens_sso_provider_id_idx;
DROP INDEX IF EXISTS auth.scim_tokens_revoked_at_idx;
DROP INDEX IF EXISTS auth.scim_tokens_expires_at_idx;
DROP INDEX IF EXISTS auth.saml_relay_states_sso_provider_id_idx;
DROP INDEX IF EXISTS auth.saml_relay_states_for_email_idx;
DROP INDEX IF EXISTS auth.saml_relay_states_created_at_idx;
DROP INDEX IF EXISTS auth.saml_providers_sso_provider_id_idx;
DROP INDEX IF EXISTS auth.refresh_tokens_updated_at_idx;
DROP INDEX IF EXISTS auth.refresh_tokens_session_id_revoked_idx;
DROP INDEX IF EXISTS auth.refresh_tokens_parent_idx;
DROP INDEX IF EXISTS auth.refresh_tokens_instance_id_user_id_idx;
DROP INDEX IF EXISTS auth.refresh_tokens_instance_id_idx;
DROP INDEX IF EXISTS auth.recovery_token_idx;
DROP INDEX IF EXISTS auth.reauthentication_token_idx;
DROP INDEX IF EXISTS auth.one_time_tokens_user_id_token_type_key;
DROP INDEX IF EXISTS auth.one_time_tokens_token_hash_hash_idx;
DROP INDEX IF EXISTS auth.one_time_tokens_relates_to_hash_idx;
DROP INDEX IF EXISTS auth.one_time_tokens_link_token_hash_hash_idx;
DROP INDEX IF EXISTS auth.oauth_consents_user_order_idx;
DROP INDEX IF EXISTS auth.oauth_consents_active_user_client_idx;
DROP INDEX IF EXISTS auth.oauth_consents_active_client_idx;
DROP INDEX IF EXISTS auth.oauth_clients_deleted_at_idx;
DROP INDEX IF EXISTS auth.oauth_auth_pending_exp_idx;
DROP INDEX IF EXISTS auth.mfa_recovery_codes_set_id_idx;
DROP INDEX IF EXISTS auth.mfa_factors_user_id_idx;
DROP INDEX IF EXISTS auth.mfa_factors_user_friendly_name_unique;
DROP INDEX IF EXISTS auth.mfa_challenge_created_at_idx;
DROP INDEX IF EXISTS auth.idx_users_name;
DROP INDEX IF EXISTS auth.idx_users_last_sign_in_at_desc;
DROP INDEX IF EXISTS auth.idx_users_email;
DROP INDEX IF EXISTS auth.idx_users_created_at_desc;
DROP INDEX IF EXISTS auth.idx_user_id_auth_method;
DROP INDEX IF EXISTS auth.idx_oauth_client_states_created_at;
DROP INDEX IF EXISTS auth.idx_auth_code;
DROP INDEX IF EXISTS auth.identities_user_id_idx;
DROP INDEX IF EXISTS auth.identities_email_idx;
DROP INDEX IF EXISTS auth.flow_state_created_at_idx;
DROP INDEX IF EXISTS auth.factor_id_created_at_idx;
DROP INDEX IF EXISTS auth.email_change_token_new_idx;
DROP INDEX IF EXISTS auth.email_change_token_current_idx;
DROP INDEX IF EXISTS auth.custom_oauth_providers_provider_type_idx;
DROP INDEX IF EXISTS auth.custom_oauth_providers_identifier_idx;
DROP INDEX IF EXISTS auth.custom_oauth_providers_enabled_idx;
DROP INDEX IF EXISTS auth.custom_oauth_providers_created_at_idx;
DROP INDEX IF EXISTS auth.confirmation_token_idx;
DROP INDEX IF EXISTS auth.audit_logs_instance_id_idx;
ALTER TABLE IF EXISTS ONLY storage.vector_indexes DROP CONSTRAINT IF EXISTS vector_indexes_pkey;
ALTER TABLE IF EXISTS ONLY storage.s3_multipart_uploads DROP CONSTRAINT IF EXISTS s3_multipart_uploads_pkey;
ALTER TABLE IF EXISTS ONLY storage.s3_multipart_uploads_parts DROP CONSTRAINT IF EXISTS s3_multipart_uploads_parts_pkey;
ALTER TABLE IF EXISTS ONLY storage.objects DROP CONSTRAINT IF EXISTS objects_pkey;
ALTER TABLE IF EXISTS ONLY storage.migrations DROP CONSTRAINT IF EXISTS migrations_pkey;
ALTER TABLE IF EXISTS ONLY storage.migrations DROP CONSTRAINT IF EXISTS migrations_name_key;
ALTER TABLE IF EXISTS ONLY storage.lifecycle_abandoned_artifacts DROP CONSTRAINT IF EXISTS lifecycle_abandoned_artifacts_pkey;
ALTER TABLE IF EXISTS ONLY storage.buckets_vectors DROP CONSTRAINT IF EXISTS buckets_vectors_pkey;
ALTER TABLE IF EXISTS ONLY storage.buckets DROP CONSTRAINT IF EXISTS buckets_pkey;
ALTER TABLE IF EXISTS ONLY storage.buckets_analytics DROP CONSTRAINT IF EXISTS buckets_analytics_pkey;
ALTER TABLE IF EXISTS ONLY storage.bucket_lifecycle_states DROP CONSTRAINT IF EXISTS bucket_lifecycle_states_pkey;
ALTER TABLE IF EXISTS ONLY realtime.schema_migrations DROP CONSTRAINT IF EXISTS schema_migrations_pkey;
ALTER TABLE IF EXISTS ONLY realtime.subscription DROP CONSTRAINT IF EXISTS pk_subscription;
ALTER TABLE IF EXISTS ONLY realtime.messages DROP CONSTRAINT IF EXISTS messages_pkey;
ALTER TABLE IF EXISTS realtime.messages DROP CONSTRAINT IF EXISTS messages_payload_exclusive;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_key;
ALTER TABLE IF EXISTS ONLY public.team_photos DROP CONSTRAINT IF EXISTS team_photos_pkey;
ALTER TABLE IF EXISTS ONLY public.resources DROP CONSTRAINT IF EXISTS resources_pkey;
ALTER TABLE IF EXISTS ONLY public.groups DROP CONSTRAINT IF EXISTS groups_pkey;
ALTER TABLE IF EXISTS ONLY public.groups DROP CONSTRAINT IF EXISTS groups_name_key;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS events_pkey;
ALTER TABLE IF EXISTS ONLY public.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_pkey;
ALTER TABLE IF EXISTS ONLY public.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_event_id_user_id_key;
ALTER TABLE IF EXISTS ONLY public.chat_reactions DROP CONSTRAINT IF EXISTS chat_reactions_pkey;
ALTER TABLE IF EXISTS ONLY public.chat_logs DROP CONSTRAINT IF EXISTS chat_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.admin_group_categories DROP CONSTRAINT IF EXISTS admin_group_categories_pkey;
ALTER TABLE IF EXISTS ONLY auth.webauthn_credentials DROP CONSTRAINT IF EXISTS webauthn_credentials_pkey;
ALTER TABLE IF EXISTS ONLY auth.webauthn_challenges DROP CONSTRAINT IF EXISTS webauthn_challenges_pkey;
ALTER TABLE IF EXISTS ONLY auth.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY auth.users DROP CONSTRAINT IF EXISTS users_phone_key;
ALTER TABLE IF EXISTS ONLY auth.sso_providers DROP CONSTRAINT IF EXISTS sso_providers_pkey;
ALTER TABLE IF EXISTS ONLY auth.sso_domains DROP CONSTRAINT IF EXISTS sso_domains_pkey;
ALTER TABLE IF EXISTS ONLY auth.sessions DROP CONSTRAINT IF EXISTS sessions_pkey;
ALTER TABLE IF EXISTS ONLY auth.scim_users DROP CONSTRAINT IF EXISTS scim_users_pkey;
ALTER TABLE IF EXISTS ONLY auth.scim_tokens DROP CONSTRAINT IF EXISTS scim_tokens_pkey;
ALTER TABLE IF EXISTS ONLY auth.schema_migrations DROP CONSTRAINT IF EXISTS schema_migrations_pkey;
ALTER TABLE IF EXISTS ONLY auth.saml_relay_states DROP CONSTRAINT IF EXISTS saml_relay_states_pkey;
ALTER TABLE IF EXISTS ONLY auth.saml_providers DROP CONSTRAINT IF EXISTS saml_providers_pkey;
ALTER TABLE IF EXISTS ONLY auth.saml_providers DROP CONSTRAINT IF EXISTS saml_providers_entity_id_key;
ALTER TABLE IF EXISTS ONLY auth.refresh_tokens DROP CONSTRAINT IF EXISTS refresh_tokens_token_unique;
ALTER TABLE IF EXISTS ONLY auth.refresh_tokens DROP CONSTRAINT IF EXISTS refresh_tokens_pkey;
ALTER TABLE IF EXISTS ONLY auth.one_time_tokens DROP CONSTRAINT IF EXISTS one_time_tokens_pkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_consents DROP CONSTRAINT IF EXISTS oauth_consents_user_client_unique;
ALTER TABLE IF EXISTS ONLY auth.oauth_consents DROP CONSTRAINT IF EXISTS oauth_consents_pkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_clients DROP CONSTRAINT IF EXISTS oauth_clients_pkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_client_states DROP CONSTRAINT IF EXISTS oauth_client_states_pkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_authorizations DROP CONSTRAINT IF EXISTS oauth_authorizations_pkey;
ALTER TABLE IF EXISTS ONLY auth.oauth_authorizations DROP CONSTRAINT IF EXISTS oauth_authorizations_authorization_id_key;
ALTER TABLE IF EXISTS ONLY auth.oauth_authorizations DROP CONSTRAINT IF EXISTS oauth_authorizations_authorization_code_key;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_codes DROP CONSTRAINT IF EXISTS mfa_recovery_codes_pkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_code_sets DROP CONSTRAINT IF EXISTS mfa_recovery_code_sets_user_id_key;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_code_sets DROP CONSTRAINT IF EXISTS mfa_recovery_code_sets_pkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_recovery_code_sets DROP CONSTRAINT IF EXISTS mfa_recovery_code_sets_mfa_factor_id_key;
ALTER TABLE IF EXISTS ONLY auth.mfa_factors DROP CONSTRAINT IF EXISTS mfa_factors_pkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_factors DROP CONSTRAINT IF EXISTS mfa_factors_last_challenged_at_key;
ALTER TABLE IF EXISTS ONLY auth.mfa_challenges DROP CONSTRAINT IF EXISTS mfa_challenges_pkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_amr_claims DROP CONSTRAINT IF EXISTS mfa_amr_claims_session_id_authentication_method_pkey;
ALTER TABLE IF EXISTS ONLY auth.instances DROP CONSTRAINT IF EXISTS instances_pkey;
ALTER TABLE IF EXISTS ONLY auth.identities DROP CONSTRAINT IF EXISTS identities_provider_id_provider_unique;
ALTER TABLE IF EXISTS ONLY auth.identities DROP CONSTRAINT IF EXISTS identities_pkey;
ALTER TABLE IF EXISTS ONLY auth.flow_state DROP CONSTRAINT IF EXISTS flow_state_pkey;
ALTER TABLE IF EXISTS ONLY auth.custom_oauth_providers DROP CONSTRAINT IF EXISTS custom_oauth_providers_pkey;
ALTER TABLE IF EXISTS ONLY auth.custom_oauth_providers DROP CONSTRAINT IF EXISTS custom_oauth_providers_identifier_key;
ALTER TABLE IF EXISTS ONLY auth.audit_log_entries DROP CONSTRAINT IF EXISTS audit_log_entries_pkey;
ALTER TABLE IF EXISTS ONLY auth.mfa_amr_claims DROP CONSTRAINT IF EXISTS amr_id_pk;
ALTER TABLE IF EXISTS auth.refresh_tokens ALTER COLUMN id DROP DEFAULT;
DROP TABLE IF EXISTS storage.vector_indexes;
DROP TABLE IF EXISTS storage.s3_multipart_uploads_parts;
DROP TABLE IF EXISTS storage.s3_multipart_uploads;
DROP TABLE IF EXISTS storage.objects;
DROP TABLE IF EXISTS storage.migrations;
DROP TABLE IF EXISTS storage.lifecycle_abandoned_artifacts;
DROP TABLE IF EXISTS storage.buckets_vectors;
DROP TABLE IF EXISTS storage.buckets_analytics;
DROP TABLE IF EXISTS storage.buckets;
DROP TABLE IF EXISTS storage.bucket_lifecycle_states;
DROP TABLE IF EXISTS realtime.subscription;
DROP TABLE IF EXISTS realtime.schema_migrations;
DROP TABLE IF EXISTS realtime.messages;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.team_photos;
DROP TABLE IF EXISTS public.resources;
DROP TABLE IF EXISTS public.groups;
DROP TABLE IF EXISTS public.events;
DROP TABLE IF EXISTS public.event_rsvps;
DROP TABLE IF EXISTS public.chat_reactions;
DROP TABLE IF EXISTS public.chat_logs;
DROP TABLE IF EXISTS public.admin_group_categories;
DROP TABLE IF EXISTS auth.webauthn_credentials;
DROP TABLE IF EXISTS auth.webauthn_challenges;
DROP TABLE IF EXISTS auth.users;
DROP TABLE IF EXISTS auth.sso_providers;
DROP TABLE IF EXISTS auth.sso_domains;
DROP TABLE IF EXISTS auth.sessions;
DROP TABLE IF EXISTS auth.scim_users;
DROP TABLE IF EXISTS auth.scim_tokens;
DROP TABLE IF EXISTS auth.schema_migrations;
DROP TABLE IF EXISTS auth.saml_relay_states;
DROP TABLE IF EXISTS auth.saml_providers;
DROP SEQUENCE IF EXISTS auth.refresh_tokens_id_seq;
DROP TABLE IF EXISTS auth.refresh_tokens;
DROP TABLE IF EXISTS auth.one_time_tokens;
DROP TABLE IF EXISTS auth.oauth_consents;
DROP TABLE IF EXISTS auth.oauth_clients;
DROP TABLE IF EXISTS auth.oauth_client_states;
DROP TABLE IF EXISTS auth.oauth_authorizations;
DROP TABLE IF EXISTS auth.mfa_recovery_codes;
DROP TABLE IF EXISTS auth.mfa_recovery_code_sets;
DROP TABLE IF EXISTS auth.mfa_factors;
DROP TABLE IF EXISTS auth.mfa_challenges;
DROP TABLE IF EXISTS auth.mfa_amr_claims;
DROP TABLE IF EXISTS auth.instances;
DROP TABLE IF EXISTS auth.identities;
DROP TABLE IF EXISTS auth.flow_state;
DROP TABLE IF EXISTS auth.custom_oauth_providers;
DROP TABLE IF EXISTS auth.audit_log_entries;
DROP FUNCTION IF EXISTS storage.wake_lifecycle_state();
DROP FUNCTION IF EXISTS storage.update_updated_at_column();
DROP FUNCTION IF EXISTS storage.search_v2(prefix text, bucket_name text, limits integer, levels integer, start_after text, sort_order text, sort_column text, sort_column_after text, noncurrent_versions text, delete_markers text, start_after_archived_at timestamp with time zone, start_after_version text, start_after_is_continuation boolean);
DROP FUNCTION IF EXISTS storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text, noncurrent_versions text, delete_markers text, p_start_after_version text);
DROP FUNCTION IF EXISTS storage.search(prefix text, bucketname text, limits integer, levels integer, offsets integer, search text, sortcolumn text, sortorder text, noncurrent_versions text, delete_markers text);
DROP FUNCTION IF EXISTS storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean);
DROP FUNCTION IF EXISTS storage.protect_delete();
DROP FUNCTION IF EXISTS storage.protect_bucket_control_columns();
DROP FUNCTION IF EXISTS storage.protect_active_lifecycle_states();
DROP FUNCTION IF EXISTS storage.operation();
DROP FUNCTION IF EXISTS storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer, start_after text, next_token text, sort_order text, noncurrent_versions text, delete_markers text, next_token_archived_at timestamp with time zone, next_token_version text);
DROP FUNCTION IF EXISTS storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer, next_key_token text, next_upload_token text, raw_prefix_param text);
DROP FUNCTION IF EXISTS storage.get_size_by_bucket(noncurrent_versions text, delete_markers text);
DROP FUNCTION IF EXISTS storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text);
DROP FUNCTION IF EXISTS storage.foldername(name text);
DROP FUNCTION IF EXISTS storage.filename(name text);
DROP FUNCTION IF EXISTS storage.extension(name text);
DROP FUNCTION IF EXISTS storage.enforce_versioning_status_transition();
DROP FUNCTION IF EXISTS storage.enforce_bucket_name_length();
DROP FUNCTION IF EXISTS storage.enforce_bucket_lifecycle_service_role();
DROP FUNCTION IF EXISTS storage.delete_lifecycle_objects(object_ids uuid[]);
DROP FUNCTION IF EXISTS storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb);
DROP FUNCTION IF EXISTS storage.allow_only_operation(expected_operation text);
DROP FUNCTION IF EXISTS storage.allow_any_operation(expected_operations text[]);
DROP FUNCTION IF EXISTS realtime.wal2json_escape_identifier(name text);
DROP FUNCTION IF EXISTS realtime.topic();
DROP FUNCTION IF EXISTS realtime.to_regrole(role_name text);
DROP FUNCTION IF EXISTS realtime.subscription_check_filters();
DROP FUNCTION IF EXISTS realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]);
DROP FUNCTION IF EXISTS realtime.send_binary(payload bytea, event text, topic text, private boolean);
DROP FUNCTION IF EXISTS realtime.send(payload jsonb, event text, topic text, private boolean);
DROP FUNCTION IF EXISTS realtime.quote_wal2json(entity regclass);
DROP FUNCTION IF EXISTS realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer);
DROP FUNCTION IF EXISTS realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer);
DROP FUNCTION IF EXISTS realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]);
DROP FUNCTION IF EXISTS realtime.filters_hash(filters realtime.user_defined_filter[]);
DROP FUNCTION IF EXISTS realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean);
DROP FUNCTION IF EXISTS realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text);
DROP FUNCTION IF EXISTS realtime."cast"(val text, type_ regtype);
DROP FUNCTION IF EXISTS realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]);
DROP FUNCTION IF EXISTS realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text);
DROP FUNCTION IF EXISTS realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]);
DROP FUNCTION IF EXISTS realtime.apply_rls(wal jsonb, max_record_bytes integer);
DROP FUNCTION IF EXISTS public.recent_group_witness_chats(p_chat_ids text[]);
DROP FUNCTION IF EXISTS public.recent_group_witness_activity();
DROP FUNCTION IF EXISTS public.is_super_admin();
DROP FUNCTION IF EXISTS public.is_group_leader(target_group_id text);
DROP FUNCTION IF EXISTS public.current_profile_role();
DROP FUNCTION IF EXISTS public.current_profile_id();
DROP FUNCTION IF EXISTS public.current_profile_group_id();
DROP FUNCTION IF EXISTS public.chat_reaction_users(p_chat_id text, p_emoji text);
DROP FUNCTION IF EXISTS public.can_react_to_chat(p_chat_id text);
DROP FUNCTION IF EXISTS public.admin_user_setup_status();
DROP FUNCTION IF EXISTS pgbouncer.get_auth(p_usename text);
DROP FUNCTION IF EXISTS graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb);
DROP FUNCTION IF EXISTS extensions.set_graphql_placeholder();
DROP FUNCTION IF EXISTS extensions.pgrst_drop_watch();
DROP FUNCTION IF EXISTS extensions.pgrst_ddl_watch();
DROP FUNCTION IF EXISTS extensions.grant_pg_net_access();
DROP FUNCTION IF EXISTS extensions.grant_pg_graphql_access();
DROP FUNCTION IF EXISTS extensions.grant_pg_cron_access();
DROP FUNCTION IF EXISTS auth.uid();
DROP FUNCTION IF EXISTS auth.role();
DROP FUNCTION IF EXISTS auth.jwt();
DROP FUNCTION IF EXISTS auth.email();
DROP TYPE IF EXISTS storage.buckettype;
DROP TYPE IF EXISTS realtime.wal_rls;
DROP TYPE IF EXISTS realtime.wal_column;
DROP TYPE IF EXISTS realtime.user_defined_filter;
DROP TYPE IF EXISTS realtime.equality_op;
DROP TYPE IF EXISTS realtime.action;
DROP TYPE IF EXISTS auth.one_time_token_type;
DROP TYPE IF EXISTS auth.oauth_response_type;
DROP TYPE IF EXISTS auth.oauth_registration_type;
DROP TYPE IF EXISTS auth.oauth_client_type;
DROP TYPE IF EXISTS auth.oauth_authorization_status;
DROP TYPE IF EXISTS auth.factor_type;
DROP TYPE IF EXISTS auth.factor_status;
DROP TYPE IF EXISTS auth.code_challenge_method;
DROP TYPE IF EXISTS auth.aal_level;
DROP EXTENSION IF EXISTS "uuid-ossp";
DROP EXTENSION IF EXISTS supabase_vault;
DROP EXTENSION IF EXISTS pgcrypto;
DROP EXTENSION IF EXISTS pg_stat_statements;
DROP SCHEMA IF EXISTS vault;
DROP SCHEMA IF EXISTS storage;
DROP SCHEMA IF EXISTS realtime;
DROP SCHEMA IF EXISTS pgbouncer;
DROP SCHEMA IF EXISTS graphql_public;
DROP SCHEMA IF EXISTS graphql;
DROP SCHEMA IF EXISTS extensions;
DROP SCHEMA IF EXISTS auth;
--
-- Name: auth; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA auth;


--
-- Name: extensions; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA extensions;


--
-- Name: graphql; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA graphql;


--
-- Name: graphql_public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA graphql_public;


--
-- Name: pgbouncer; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA pgbouncer;


--
-- Name: realtime; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA realtime;


--
-- Name: storage; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA storage;


--
-- Name: vault; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA vault;


--
-- Name: pg_stat_statements; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_stat_statements WITH SCHEMA extensions;


--
-- Name: EXTENSION pg_stat_statements; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_stat_statements IS 'track planning and execution statistics of all SQL statements executed';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: supabase_vault; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;


--
-- Name: EXTENSION supabase_vault; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION supabase_vault IS 'Supabase Vault Extension';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: aal_level; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.aal_level AS ENUM (
    'aal1',
    'aal2',
    'aal3'
);


--
-- Name: code_challenge_method; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.code_challenge_method AS ENUM (
    's256',
    'plain'
);


--
-- Name: factor_status; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.factor_status AS ENUM (
    'unverified',
    'verified'
);


--
-- Name: factor_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.factor_type AS ENUM (
    'totp',
    'webauthn',
    'phone',
    'recovery_code'
);


--
-- Name: oauth_authorization_status; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_authorization_status AS ENUM (
    'pending',
    'approved',
    'denied',
    'expired'
);


--
-- Name: oauth_client_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_client_type AS ENUM (
    'public',
    'confidential'
);


--
-- Name: oauth_registration_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_registration_type AS ENUM (
    'dynamic',
    'manual'
);


--
-- Name: oauth_response_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_response_type AS ENUM (
    'code'
);


--
-- Name: one_time_token_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.one_time_token_type AS ENUM (
    'confirmation_token',
    'reauthentication_token',
    'recovery_token',
    'email_change_token_new',
    'email_change_token_current',
    'phone_change_token'
);


--
-- Name: action; Type: TYPE; Schema: realtime; Owner: -
--

CREATE TYPE realtime.action AS ENUM (
    'INSERT',
    'UPDATE',
    'DELETE',
    'TRUNCATE',
    'ERROR'
);


--
-- Name: equality_op; Type: TYPE; Schema: realtime; Owner: -
--

CREATE TYPE realtime.equality_op AS ENUM (
    'eq',
    'neq',
    'lt',
    'lte',
    'gt',
    'gte',
    'in',
    'like',
    'ilike',
    'is',
    'match',
    'imatch',
    'isdistinct'
);


--
-- Name: user_defined_filter; Type: TYPE; Schema: realtime; Owner: -
--

CREATE TYPE realtime.user_defined_filter AS (
	column_name text,
	op realtime.equality_op,
	value text,
	negate boolean
);


--
-- Name: wal_column; Type: TYPE; Schema: realtime; Owner: -
--

CREATE TYPE realtime.wal_column AS (
	name text,
	type_name text,
	type_oid oid,
	value jsonb,
	is_pkey boolean,
	is_selectable boolean
);


--
-- Name: wal_rls; Type: TYPE; Schema: realtime; Owner: -
--

CREATE TYPE realtime.wal_rls AS (
	wal jsonb,
	is_rls_enabled boolean,
	subscription_ids uuid[],
	errors text[]
);


--
-- Name: buckettype; Type: TYPE; Schema: storage; Owner: -
--

CREATE TYPE storage.buckettype AS ENUM (
    'STANDARD',
    'ANALYTICS',
    'VECTOR'
);


--
-- Name: email(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.email() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email')
  )::text
$$;


--
-- Name: FUNCTION email(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.email() IS 'Deprecated. Use auth.jwt() -> ''email'' instead.';


--
-- Name: jwt(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.jwt() RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$
  select 
    coalesce(
        nullif(current_setting('request.jwt.claim', true), ''),
        nullif(current_setting('request.jwt.claims', true), '')
    )::jsonb
$$;


--
-- Name: role(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.role() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;


--
-- Name: FUNCTION role(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.role() IS 'Deprecated. Use auth.jwt() -> ''role'' instead.';


--
-- Name: uid(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.uid() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;


--
-- Name: FUNCTION uid(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.uid() IS 'Deprecated. Use auth.jwt() -> ''sub'' instead.';


--
-- Name: grant_pg_cron_access(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.grant_pg_cron_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF EXISTS (
    SELECT
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_cron'
  )
  THEN
    grant usage on schema cron to postgres with grant option;

    alter default privileges in schema cron grant all on tables to postgres with grant option;
    alter default privileges in schema cron grant all on functions to postgres with grant option;
    alter default privileges in schema cron grant all on sequences to postgres with grant option;

    alter default privileges for user supabase_admin in schema cron grant all
        on sequences to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on tables to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on functions to postgres with grant option;

    grant all privileges on all tables in schema cron to postgres with grant option;
    revoke all on table cron.job from postgres;
    grant select on table cron.job to postgres with grant option;
    revoke trigger on cron.job_run_details from postgres;
  END IF;
END;
$$;


--
-- Name: FUNCTION grant_pg_cron_access(); Type: COMMENT; Schema: extensions; Owner: -
--

COMMENT ON FUNCTION extensions.grant_pg_cron_access() IS 'Grants access to pg_cron';


--
-- Name: grant_pg_graphql_access(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.grant_pg_graphql_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $_$
begin
    if not exists (
        select 1
        from pg_catalog.pg_event_trigger_ddl_commands() ev
        join pg_catalog.pg_extension e on ev.objid = e.oid
        where e.extname = 'pg_graphql'
    ) then
        return;
    end if;

    drop function if exists graphql_public.graphql;
    create or replace function graphql_public.graphql(
        "operationName" text default null,
        query text default null,
        variables jsonb default null,
        extensions jsonb default null
    )
        returns jsonb
        language sql
    as $$
        select graphql.resolve(
            query := query,
            variables := coalesce(variables, '{}'),
            "operationName" := "operationName",
            extensions := extensions
        );
    $$;

    -- Attach the wrapper to the extension so DROP EXTENSION cascades to it,
    -- which in turn triggers set_graphql_placeholder to reinstall the "not enabled" stub.
    alter extension pg_graphql add function graphql_public.graphql(text, text, jsonb, jsonb);

    grant usage on schema graphql to postgres, anon, authenticated, service_role;
    grant execute on function graphql.resolve to postgres, anon, authenticated, service_role;
    grant usage on schema graphql to postgres with grant option;
    grant usage on schema graphql_public to postgres with grant option;
end;
$_$;


--
-- Name: FUNCTION grant_pg_graphql_access(); Type: COMMENT; Schema: extensions; Owner: -
--

COMMENT ON FUNCTION extensions.grant_pg_graphql_access() IS 'Grants access to pg_graphql';


--
-- Name: grant_pg_net_access(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.grant_pg_net_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_net'
  )
  THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_functions_admin'
    )
    THEN
      CREATE USER supabase_functions_admin NOINHERIT CREATEROLE LOGIN NOREPLICATION;
    END IF;

    GRANT USAGE ON SCHEMA net TO supabase_functions_admin, postgres, anon, authenticated, service_role;

    IF EXISTS (
      SELECT FROM pg_extension
      WHERE extname = 'pg_net'
      -- all versions in use on existing projects as of 2025-02-20
      -- version 0.12.0 onwards don't need these applied
      AND extversion IN ('0.2', '0.6', '0.7', '0.7.1', '0.8.0', '0.10.0', '0.11.0')
    ) THEN
      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;

      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;

      REVOKE ALL ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;
      REVOKE ALL ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;

      GRANT EXECUTE ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
    END IF;
  END IF;
END;
$$;


--
-- Name: FUNCTION grant_pg_net_access(); Type: COMMENT; Schema: extensions; Owner: -
--

COMMENT ON FUNCTION extensions.grant_pg_net_access() IS 'Grants access to pg_net';


--
-- Name: pgrst_ddl_watch(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.pgrst_ddl_watch() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
  cmd record;
  obj_schema text;
BEGIN
  FOR cmd IN SELECT * FROM pg_event_trigger_ddl_commands()
  LOOP
    -- triggers and rules have no schema of their own (schema_name is NULL),
    -- so use the schema of the table they belong to
    obj_schema := CASE
      WHEN cmd.object_type IN ('trigger', 'rule')
        THEN (pg_identify_object_as_address(cmd.classid, cmd.objid, cmd.objsubid)).object_names[1]
      ELSE cmd.schema_name
    END;

    IF cmd.command_tag IN (
      'CREATE SCHEMA', 'ALTER SCHEMA'
    , 'CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO', 'ALTER TABLE'
    , 'CREATE FOREIGN TABLE', 'ALTER FOREIGN TABLE'
    , 'CREATE VIEW', 'ALTER VIEW'
    , 'CREATE MATERIALIZED VIEW', 'ALTER MATERIALIZED VIEW'
    , 'CREATE FUNCTION', 'ALTER FUNCTION'
    , 'CREATE TRIGGER'
    , 'CREATE TYPE', 'ALTER TYPE'
    , 'CREATE RULE'
    , 'COMMENT'
    )
    -- don't notify in case of CREATE TEMP table or other objects created on pg_temp
    -- also exclude any objects inside Supabase schemas
    AND COALESCE(obj_schema, '') NOT IN ('pg_temp', 'auth', 'realtime', '_realtime', 'storage')
    THEN
      NOTIFY pgrst, 'reload schema';
    END IF;
  END LOOP;
END; $$;


--
-- Name: pgrst_drop_watch(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.pgrst_drop_watch() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
  obj record;
  obj_schema text;
BEGIN
  FOR obj IN SELECT * FROM pg_event_trigger_dropped_objects()
  LOOP
    -- triggers and rules have no schema of their own (schema_name is NULL),
    -- so use the schema of the table they belonged to
    obj_schema := CASE
      WHEN obj.object_type IN ('trigger', 'rule') THEN obj.address_names[1]
      ELSE obj.schema_name
    END;

    IF obj.object_type IN (
      'schema'
    , 'table'
    , 'foreign table'
    , 'view'
    , 'materialized view'
    , 'function'
    , 'trigger'
    , 'type'
    , 'rule'
    )
    AND obj.is_temporary IS false -- no pg_temp objects
    -- also exclude any objects inside Supabase schemas
    AND COALESCE(obj_schema, '') NOT IN ('pg_temp', 'auth', 'realtime', '_realtime', 'storage')
    THEN
      NOTIFY pgrst, 'reload schema';
    END IF;
  END LOOP;
END; $$;


--
-- Name: set_graphql_placeholder(); Type: FUNCTION; Schema: extensions; Owner: -
--

CREATE FUNCTION extensions.set_graphql_placeholder() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $_$
    DECLARE
    graphql_is_dropped bool;
    BEGIN
    graphql_is_dropped = (
        SELECT ev.schema_name = 'graphql_public'
        FROM pg_event_trigger_dropped_objects() AS ev
        WHERE ev.schema_name = 'graphql_public'
    );

    IF graphql_is_dropped
    THEN
        create or replace function graphql_public.graphql(
            "operationName" text default null,
            query text default null,
            variables jsonb default null,
            extensions jsonb default null
        )
            returns jsonb
            language plpgsql
            set search_path to ''
        as $$
            DECLARE
                server_version float;
            BEGIN
                server_version = (SELECT (SPLIT_PART((select version()), ' ', 2))::float);

                IF server_version >= 14 THEN
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql extension is not enabled.'
                            )
                        )
                    );
                ELSE
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql is only available on projects running Postgres 14 onwards.'
                            )
                        )
                    );
                END IF;
            END;
        $$;
    END IF;

    END;
$_$;


--
-- Name: FUNCTION set_graphql_placeholder(); Type: COMMENT; Schema: extensions; Owner: -
--

COMMENT ON FUNCTION extensions.set_graphql_placeholder() IS 'Reintroduces placeholder function for graphql_public.graphql';


--
-- Name: graphql(text, text, jsonb, jsonb); Type: FUNCTION; Schema: graphql_public; Owner: -
--

CREATE FUNCTION graphql_public.graphql("operationName" text DEFAULT NULL::text, query text DEFAULT NULL::text, variables jsonb DEFAULT NULL::jsonb, extensions jsonb DEFAULT NULL::jsonb) RETURNS jsonb
    LANGUAGE plpgsql
    AS $$
            DECLARE
                server_version float;
            BEGIN
                server_version = (SELECT (SPLIT_PART((select version()), ' ', 2))::float);

                IF server_version >= 14 THEN
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql extension is not enabled.'
                            )
                        )
                    );
                ELSE
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql is only available on projects running Postgres 14 onwards.'
                            )
                        )
                    );
                END IF;
            END;
        $$;


--
-- Name: get_auth(text); Type: FUNCTION; Schema: pgbouncer; Owner: -
--

CREATE FUNCTION pgbouncer.get_auth(p_usename text) RETURNS TABLE(username text, password text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
  BEGIN
      RAISE DEBUG 'PgBouncer auth request: %', p_usename;

      RETURN QUERY
      SELECT
          rolname::text,
          CASE WHEN rolvaliduntil < now()
              THEN null
              ELSE rolpassword::text
          END
      FROM pg_authid
      WHERE rolname=$1 and rolcanlogin;
  END;
  $_$;


--
-- Name: admin_user_setup_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_user_setup_status() RETURNS TABLE(auth_user_id text, account_is_setup boolean)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
  IF COALESCE(public.current_profile_role(), '') NOT IN ('super_admin', 'director', 'admin') THEN
    RAISE EXCEPTION 'Only system admins, directors, and admins can view account setup status.';
  END IF;

  RETURN QUERY
  SELECT
    app_user.auth_user_id,
    auth_user.last_sign_in_at IS NOT NULL
      AND DATE_TRUNC('second', auth_user.last_sign_in_at)
        <> DATE_TRUNC('second', auth_user.created_at)
  FROM public.users AS app_user
  LEFT JOIN LATERAL (
    SELECT account.last_sign_in_at, account.created_at
    FROM auth.users AS account
    WHERE account.id::TEXT = app_user.auth_user_id
      OR LOWER(account.email) = LOWER(app_user.email)
    ORDER BY (account.id::TEXT = app_user.auth_user_id) DESC
    LIMIT 1
  ) AS auth_user ON TRUE
  WHERE public.is_super_admin()
     OR app_user.group_id = public.current_profile_group_id();
END;
$$;


--
-- Name: can_react_to_chat(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_react_to_chat(p_chat_id text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_logs AS chat
    WHERE auth.uid() IS NOT NULL
      AND chat.id = p_chat_id
      AND (
        public.is_super_admin()
        OR chat.group_id = public.current_profile_group_id()
        OR (
          chat.created_at >= NOW() - INTERVAL '24 hours'
          AND chat.created_at <= NOW()
        )
      )
  )
$$;


--
-- Name: chat_reaction_users(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.chat_reaction_users(p_chat_id text, p_emoji text) RETURNS TABLE(full_name text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT reactor.full_name
  FROM public.chat_reactions AS reaction
  JOIN public.users AS reactor ON reactor.auth_user_id = reaction.user_id
  WHERE auth.uid() IS NOT NULL
    AND public.can_react_to_chat(p_chat_id)
    AND reaction.chat_id = p_chat_id
    AND reaction.emoji = p_emoji
  ORDER BY reactor.full_name
$$;


--
-- Name: current_profile_group_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.current_profile_group_id() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT group_id FROM public.users WHERE auth_user_id = public.current_profile_id()
$$;


--
-- Name: current_profile_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.current_profile_id() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT auth_user_id
  FROM public.users
  WHERE auth_user_id = auth.uid()::TEXT
     OR LOWER(email) = LOWER((auth.jwt() ->> 'email'))
  LIMIT 1
$$;


--
-- Name: current_profile_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.current_profile_role() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT role FROM public.users WHERE auth_user_id = public.current_profile_id()
$$;


--
-- Name: is_group_leader(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_group_leader(target_group_id text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT public.is_super_admin()
      OR (public.current_profile_group_id() = target_group_id
          AND public.current_profile_role() IN ('director', 'admin'))
$$;


--
-- Name: is_super_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_super_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT public.current_profile_role() = 'super_admin'
$$;


--
-- Name: recent_group_witness_activity(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recent_group_witness_activity() RETURNS TABLE(participants text[], group_name text, country text, chat_count bigint, chat_ids text[])
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  WITH recent_chats AS (
    SELECT
      chat_logs.id,
      chat_logs.group_id,
      groups.name AS group_name,
      groups.country,
      CASE
        WHEN COALESCE(cardinality(chat_logs.evangelists), 0) = 0
          THEN ARRAY[COALESCE(users.auth_user_id, users.full_name, 'Unknown')]
        ELSE chat_logs.evangelists
      END AS evangelists
    FROM public.chat_logs AS chat_logs
    LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
    JOIN public.groups AS groups ON groups.id = chat_logs.group_id
    WHERE auth.uid() IS NOT NULL
      AND chat_logs.created_at >= NOW() - INTERVAL '24 hours'
      AND chat_logs.created_at <= NOW()
  ),
  chats_with_teams AS (
    SELECT
      recent_chats.id,
      recent_chats.group_id,
      recent_chats.group_name,
      recent_chats.country,
      teams.participant_keys,
      teams.participants
    FROM recent_chats
    CROSS JOIN LATERAL (
      SELECT
        ARRAY_AGG(team.person_key ORDER BY team.person_key) AS participant_keys,
        ARRAY_AGG(team.person_name ORDER BY team.person_key) AS participants
      FROM (
        SELECT
          LOWER(BTRIM(participant.value)) AS person_key,
          MIN(BTRIM(COALESCE(user_profile.full_name, participant.value))) AS person_name
        FROM UNNEST(recent_chats.evangelists) AS participant(value)
        LEFT JOIN LATERAL (
          SELECT users.full_name
          FROM public.users AS users
          WHERE users.auth_user_id = participant.value
          LIMIT 1
        ) AS user_profile ON TRUE
        WHERE BTRIM(participant.value) <> ''
        GROUP BY LOWER(BTRIM(participant.value))
      ) AS team
    ) AS teams
  )
  SELECT
    chats_with_teams.participants,
    chats_with_teams.group_name,
    chats_with_teams.country,
    COUNT(*)::BIGINT,
    ARRAY_AGG(chats_with_teams.id ORDER BY chats_with_teams.id)
  FROM chats_with_teams
  WHERE auth.uid() IS NOT NULL
    AND cardinality(chats_with_teams.participants) > 0
  GROUP BY
    chats_with_teams.participant_keys,
    chats_with_teams.participants,
    chats_with_teams.group_id,
    chats_with_teams.group_name,
    chats_with_teams.country
$$;


--
-- Name: recent_group_witness_chats(text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.recent_group_witness_chats(p_chat_ids text[]) RETURNS TABLE(id text, author_id text, author_name text, group_name text, person_name text, log_date date, evangelists text[], progress integer, heard_gospel_count integer, professed_count integer, notes text, location text, photo_url text, created_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT
    chat_logs.id,
    chat_logs.author_id,
    COALESCE(users.full_name, ''),
    groups.name,
    chat_logs.person_name,
    chat_logs.log_date,
    ARRAY(
      SELECT COALESCE(
        (
          SELECT participant_user.full_name
          FROM public.users AS participant_user
          WHERE participant_user.auth_user_id = participant.value
          LIMIT 1
        ),
        participant.value
      )
      FROM UNNEST(chat_logs.evangelists) WITH ORDINALITY AS participant(value, ordinal)
      ORDER BY participant.ordinal
    ),
    chat_logs.progress,
    chat_logs.heard_gospel_count,
    chat_logs.professed_count,
    chat_logs.notes,
    chat_logs.location,
    chat_logs.photo_url,
    chat_logs.created_at
  FROM public.chat_logs AS chat_logs
  LEFT JOIN public.users AS users ON users.auth_user_id = chat_logs.author_id
  JOIN public.groups AS groups ON groups.id = chat_logs.group_id
  WHERE auth.uid() IS NOT NULL
    AND chat_logs.id = ANY(p_chat_ids)
    AND chat_logs.created_at >= NOW() - INTERVAL '24 hours'
    AND chat_logs.created_at <= NOW()
  ORDER BY chat_logs.created_at DESC
$$;


--
-- Name: apply_rls(jsonb, integer); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer DEFAULT (1024 * 1024)) RETURNS SETOF realtime.wal_rls
    LANGUAGE plpgsql
    AS $$
declare
    -- Regclass of the table e.g. public.notes
    entity_ regclass = (quote_ident(wal ->> 'schema') || '.' || quote_ident(wal ->> 'table'))::regclass;

    -- I, U, D, T: insert, update ...
    action realtime.action = (
        case wal ->> 'action'
            when 'I' then 'INSERT'
            when 'U' then 'UPDATE'
            when 'D' then 'DELETE'
            else 'ERROR'
        end
    );

    -- Is row level security enabled for the table
    is_rls_enabled bool = relrowsecurity from pg_class where oid = entity_;

    subscriptions realtime.subscription[] = array_agg(subs)
        from
            realtime.subscription subs
        where
            subs.entity = entity_
            -- Filter by action early - only get subscriptions interested in this action
            -- action_filter column can be: '*' (all), 'INSERT', 'UPDATE', or 'DELETE'
            and (subs.action_filter = '*' or subs.action_filter = action::text);

    -- Subscription vars
    working_role regrole;
    working_selected_columns text[];
    claimed_role regrole;
    claims jsonb;

    subscription_id uuid;
    subscription_has_access bool;
    visible_to_subscription_ids uuid[] = '{}';

    -- structured info for wal's columns
    columns realtime.wal_column[];
    -- previous identity values for update/delete
    old_columns realtime.wal_column[];

    -- the same values as wal2json sent them, which is what filters compare against
    raw_columns realtime.wal_column[] =
        array_agg((x->>'name', x->>'type', x->>'typeoid', x->'value', null, null)::realtime.wal_column)
        from jsonb_array_elements(wal -> 'columns') x;
    raw_old_columns realtime.wal_column[] =
        array_agg((x->>'name', x->>'type', x->>'typeoid', x->'value', null, null)::realtime.wal_column)
        from jsonb_array_elements(wal -> 'identity') x;

    error_record_exceeds_max_size boolean = octet_length(wal::text) > max_record_bytes;

    -- Primary jsonb output for record
    output jsonb;

    -- Loop record for iterating unique roles (outer loop)
    role_record record;
    -- Loop record for iterating unique selected_columns within a role (inner loop)
    cols_record record;
    -- Subscription ids visible at the role level (before fanning out by selected_columns)
    visible_role_sub_ids uuid[] = '{}';

begin
    perform set_config('role', null, true);

    columns =
        array_agg(
            (
                x->>'name',
                x->>'type',
                x->>'typeoid',
                realtime.cast(
                    (x->'value') #>> '{}',
                    coalesce(
                        (x->>'typeoid')::regtype, -- null when wal2json version <= 2.4
                        (x->>'type')::regtype
                    )
                ),
                (pks ->> 'name') is not null,
                true
            )::realtime.wal_column
        )
        from
            jsonb_array_elements(wal -> 'columns') x
            left join jsonb_array_elements(wal -> 'pk') pks
                on (x ->> 'name') = (pks ->> 'name');

    old_columns =
        array_agg(
            (
                x->>'name',
                x->>'type',
                x->>'typeoid',
                realtime.cast(
                    (x->'value') #>> '{}',
                    coalesce(
                        (x->>'typeoid')::regtype, -- null when wal2json version <= 2.4
                        (x->>'type')::regtype
                    )
                ),
                (pks ->> 'name') is not null,
                true
            )::realtime.wal_column
        )
        from
            jsonb_array_elements(wal -> 'identity') x
            left join jsonb_array_elements(wal -> 'pk') pks
                on (x ->> 'name') = (pks ->> 'name');

    for role_record in
        select claims_role
        from (select distinct claims_role from unnest(subscriptions)) t
        order by claims_role::text
    loop
        working_role := role_record.claims_role;

        -- Update `is_selectable` for columns and old_columns (once per role)
        columns =
            array_agg(
                (
                    c.name,
                    c.type_name,
                    c.type_oid,
                    c.value,
                    c.is_pkey,
                    pg_catalog.has_column_privilege(working_role, entity_, c.name, 'SELECT')
                )::realtime.wal_column
            )
            from
                unnest(columns) c;

        old_columns =
                array_agg(
                    (
                        c.name,
                        c.type_name,
                        c.type_oid,
                        c.value,
                        c.is_pkey,
                        pg_catalog.has_column_privilege(working_role, entity_, c.name, 'SELECT')
                    )::realtime.wal_column
                )
                from
                    unnest(old_columns) c;

        if action <> 'DELETE' and count(1) = 0 from unnest(columns) c where c.is_pkey then
            -- Fan out 400 error per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;
                return next (
                    jsonb_build_object(
                        'schema', wal ->> 'schema',
                        'table', wal ->> 'table',
                        'type', action
                    ),
                    is_rls_enabled,
                    (select array_agg(s.subscription_id) from unnest(subscriptions) as s where s.claims_role = working_role and (s.selected_columns is not distinct from working_selected_columns)),
                    array['Error 400: Bad Request, no primary key']
                )::realtime.wal_rls;
            end loop;

        -- The claims role does not have SELECT permission to the primary key of entity
        elsif action <> 'DELETE' and sum(c.is_selectable::int) <> count(1) from unnest(columns) c where c.is_pkey then
            -- Fan out 401 error per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;
                return next (
                    jsonb_build_object(
                        'schema', wal ->> 'schema',
                        'table', wal ->> 'table',
                        'type', action
                    ),
                    is_rls_enabled,
                    (select array_agg(s.subscription_id) from unnest(subscriptions) as s where s.claims_role = working_role and (s.selected_columns is not distinct from working_selected_columns)),
                    array['Error 401: Unauthorized']
                )::realtime.wal_rls;
            end loop;

        else
            -- Create the prepared statement (once per role)
            if is_rls_enabled and action <> 'DELETE' then
                if (select 1 from pg_prepared_statements where name = 'walrus_rls_stmt' limit 1) > 0 then
                    deallocate walrus_rls_stmt;
                end if;
                execute realtime.build_prepared_statement_sql('walrus_rls_stmt', entity_, columns);
            end if;

            -- Collect all visible subscription IDs for this role (filter check + RLS check)
            visible_role_sub_ids = '{}';

            for subscription_id, claims in (
                    select
                        subs.subscription_id,
                        subs.claims
                    from
                        unnest(subscriptions) subs
                    where
                        subs.entity = entity_
                        and subs.claims_role = working_role
                        and (
                            realtime.is_visible_through_filters(raw_columns, subs.filters)
                            or (
                              action = 'DELETE'
                              and realtime.is_visible_through_filters(raw_old_columns, subs.filters)
                            )
                        )
            ) loop

                if not is_rls_enabled or action = 'DELETE' then
                    visible_role_sub_ids = visible_role_sub_ids || subscription_id;
                else
                    -- Check if RLS allows the role to see the record
                    perform
                        -- Trim leading and trailing quotes from working_role because set_config
                        -- doesn't recognize the role as valid if they are included
                        set_config('role', trim(both '"' from working_role::text), true),
                        set_config('request.jwt.claims', claims::text, true);

                    execute 'execute walrus_rls_stmt' into subscription_has_access;

                    -- Reset the role on every FOR..LOOP batch execution.
                    -- The first batch of 10 rows is pre-fetched using the current connection role (PG internal behaviour)
                    -- then we have to reset it again otherwise it would use the role defined in the `set_config` above
                    -- to fetch the remaining rows when rows>10, which could be a user-defined role that lacks execution grants.
                    -- The flow is:
                    --   1. run batch with conn role
                    --   2. set_config working_role
                    --   3. execute walrus
                    --   4. reset role (revert)
                    --   5. repeat
                    perform set_config('role', null, true);

                    if subscription_has_access then
                        visible_role_sub_ids = visible_role_sub_ids || subscription_id;
                    end if;
                end if;
            end loop;

            perform set_config('role', null, true);

            -- Inner loop: per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;

                output = jsonb_build_object(
                    'schema', wal ->> 'schema',
                    'table', wal ->> 'table',
                    'type', action,
                    'commit_timestamp', to_char(
                        ((wal ->> 'timestamp')::timestamptz at time zone 'utc'),
                        'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'
                    ),
                    'columns', (
                        select
                            jsonb_agg(
                                jsonb_build_object(
                                    'name', pa.attname,
                                    'type', pt.typname
                                )
                                order by pa.attnum asc
                            )
                        from
                            pg_attribute pa
                            join pg_type pt
                                on pa.atttypid = pt.oid
                            left join (
                                select unnest(conkey) as pkey_attnum
                                from pg_constraint
                                where conrelid = entity_ and contype = 'p'
                            ) pk on pk.pkey_attnum = pa.attnum
                        where
                            attrelid = entity_
                            and attnum > 0
                            and pg_catalog.has_column_privilege(working_role, entity_, pa.attname, 'SELECT')
                            and (working_selected_columns is null or pa.attname = any(working_selected_columns) or pk.pkey_attnum is not null)
                    )
                )
                -- Add "record" key for insert and update
                || case
                    when action in ('INSERT', 'UPDATE') then
                        jsonb_build_object(
                            'record',
                            (
                                select
                                    jsonb_object_agg(
                                        -- if unchanged toast, get column name and value from old record
                                        coalesce((c).name, (oc).name),
                                        case
                                            when (c).name is null then (oc).value
                                            else (c).value
                                        end
                                    )
                                from
                                    unnest(columns) c
                                    full outer join unnest(old_columns) oc
                                        on (c).name = (oc).name
                                where
                                    coalesce((c).is_selectable, (oc).is_selectable)
                                    and (working_selected_columns is null or coalesce((c).name, (oc).name) = any(working_selected_columns) or coalesce((c).is_pkey, (oc).is_pkey))
                                    and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                            )
                        )
                    else '{}'::jsonb
                end
                -- Add "old_record" key for update and delete
                || case
                    when action = 'UPDATE' then
                        jsonb_build_object(
                                'old_record',
                                (
                                    select jsonb_object_agg((c).name, (c).value)
                                    from unnest(old_columns) c
                                    where
                                        (c).is_selectable
                                        and (working_selected_columns is null or (c).name = any(working_selected_columns) or (c).is_pkey)
                                        and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                                )
                            )
                    when action = 'DELETE' then
                        jsonb_build_object(
                            'old_record',
                            (
                                select jsonb_object_agg((c).name, (c).value)
                                from unnest(old_columns) c
                                where
                                    (c).is_selectable
                                    and (working_selected_columns is null or (c).name = any(working_selected_columns) or (c).is_pkey)
                                    and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                                    and ( not is_rls_enabled or (c).is_pkey ) -- if RLS enabled, we can't secure deletes so filter to pkey
                            )
                        )
                    else '{}'::jsonb
                end;

                -- Filter visible_role_sub_ids to those matching the current selected_columns group
                visible_to_subscription_ids = coalesce(
                    (
                        select array_agg(s.subscription_id)
                        from unnest(subscriptions) s
                        where s.claims_role = working_role
                          and (s.selected_columns is not distinct from working_selected_columns)
                          and s.subscription_id = any(visible_role_sub_ids)
                    ),
                    '{}'::uuid[]
                );

                return next (
                    output,
                    is_rls_enabled,
                    visible_to_subscription_ids,
                    case
                        when error_record_exceeds_max_size then array['Error 413: Payload Too Large']
                        else '{}'
                    end
                )::realtime.wal_rls;
            end loop;

        end if;
    end loop;

    perform set_config('role', null, true);
end;
$$;


--
-- Name: authorize(text, text, text, text, text, text[], text[]); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]) RETURNS record
    LANGUAGE plpgsql
    AS $$
declare
  probe_ids uuid[];
  probe_inserted_at timestamp := now() at time zone 'utc';
  visible_ids uuid[];
  ext text;
  allowed boolean;
begin
  -- The probe inserts are rolled back, but they still give the transaction an xid, so it ends
  -- in a commit. Nothing durable was written, so skip waiting on the WAL flush and sync standbys.
  -- Set outside the block below, whose rollback would undo it.
  perform set_config('synchronous_commit', 'off', true);

  -- The RAISE at the end of this block rolls back everything in it.
  begin
    probe_ids := array(select gen_random_uuid() from unnest(read_extensions));

    insert into realtime.messages (id, topic, extension, inserted_at, updated_at)
    select p.id, topic_name, p.extension, probe_inserted_at, probe_inserted_at
    from unnest(probe_ids, read_extensions) as p(id, extension);

    perform set_config('role', role_name, true),
            set_config('realtime.topic', topic_name, true),
            set_config('request.jwt.claims', claims, true),
            set_config('request.jwt.claim.sub', sub, true),
            set_config('request.jwt.claim.role', role_name, true),
            set_config('request.headers', headers, true);

    -- One lookup for every probe, by the full primary key. Skipped without probes, so the
    -- SELECT policies are not planned for a write.
    if cardinality(probe_ids) > 0 then
      visible_ids := array(
        select m.id
        from realtime.messages m
        where m.inserted_at = probe_inserted_at
          and m.id = any(probe_ids));
    end if;

    read_allowed := array(
      select p.id = any(visible_ids)
      from unnest(probe_ids) with ordinality as p(id, n)
      order by p.n);

    write_allowed := '{}';

    foreach ext in array write_extensions loop
      begin
        insert into realtime.messages (topic, extension, inserted_at, updated_at)
        values (topic_name, ext, now() at time zone 'utc', now() at time zone 'utc');

        allowed := true;
      exception when insufficient_privilege then
        allowed := false;
      end;

      write_allowed := write_allowed || allowed;
    end loop;

    raise sqlstate 'RTA01';
  exception when sqlstate 'RTA01' then
    null;
  end;
end;
$$;


--
-- Name: broadcast_changes(text, text, text, text, text, record, record, text); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text DEFAULT 'ROW'::text) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    -- Declare a variable to hold the JSONB representation of the row
    row_data jsonb := '{}'::jsonb;
BEGIN
    IF level = 'STATEMENT' THEN
        RAISE EXCEPTION 'function can only be triggered for each row, not for each statement';
    END IF;
    -- Check the operation type and handle accordingly
    IF operation = 'INSERT' OR operation = 'UPDATE' OR operation = 'DELETE' THEN
        row_data := jsonb_build_object('old_record', OLD, 'record', NEW, 'operation', operation, 'table', table_name, 'schema', table_schema);
        PERFORM realtime.send (row_data, event_name, topic_name);
    ELSE
        RAISE EXCEPTION 'Unexpected operation type: %', operation;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to process the row: %', SQLERRM;
END;

$$;


--
-- Name: build_prepared_statement_sql(text, regclass, realtime.wal_column[]); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) RETURNS text
    LANGUAGE sql
    AS $$
      /*
      Builds a sql string that, if executed, creates a prepared statement to
      tests retrive a row from *entity* by its primary key columns.
      Example
          select realtime.build_prepared_statement_sql('public.notes', '{"id"}'::text[], '{"bigint"}'::text[])
      */
          select
      'prepare ' || prepared_statement_name || ' as
          select
              exists(
                  select
                      1
                  from
                      ' || entity || '
                  where
                      ' || string_agg(quote_ident(pkc.name) || '=' || quote_nullable(pkc.value #>> '{}') , ' and ') || '
              )'
          from
              unnest(columns) pkc
          where
              pkc.is_pkey
          group by
              entity
      $$;


--
-- Name: cast(text, regtype); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime."cast"(val text, type_ regtype) RETURNS jsonb
    LANGUAGE plpgsql IMMUTABLE
    AS $$
declare
  res jsonb;
begin
  if type_::text = 'bytea' then
    return to_jsonb(val);
  end if;
  execute format('select to_jsonb(%L::'|| type_::text || ')', val) into res;
  return res;
end
$$;


--
-- Name: check_equality_op(realtime.equality_op, regtype, text, text); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) RETURNS boolean
    LANGUAGE plpgsql IMMUTABLE
    AS $$
/*
Casts *val_1* and *val_2* as type *type_* and check the *op* condition for truthiness
*/
declare
    op_symbol text = (
        case
            when op = 'eq' then '='
            when op = 'neq' then '!='
            when op = 'lt' then '<'
            when op = 'lte' then '<='
            when op = 'gt' then '>'
            when op = 'gte' then '>='
            when op = 'in' then '= any'
            else 'UNKNOWN OP'
        end
    );
    res boolean;
begin
    execute format(
        'select %L::'|| type_::text || ' ' || op_symbol
        || ' ( %L::'
        || (
            case
                when op = 'in' then type_::text || '[]'
                else type_::text end
        )
        || ')', val_1, val_2) into res;
    return res;
end;
$$;


--
-- Name: check_equality_op(realtime.equality_op, regtype, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) RETURNS boolean
    LANGUAGE plpgsql STABLE
    AS $$
declare
    op_symbol text;
    res boolean;
begin
    -- IS DISTINCT FROM / IS NOT DISTINCT FROM: infix, both sides typed literals
    if op = 'isdistinct' then
        execute format(
            'select %L::%s %s %L::%s',
            val_1,
            type_::text,
            case when negate then 'IS NOT DISTINCT FROM' else 'IS DISTINCT FROM' end,
            val_2,
            type_::text
        ) into res;
        return res;
    end if;

    -- IS requires a keyword RHS (NULL, TRUE, FALSE, UNKNOWN), not a typed literal
    if op = 'is' then
        if val_2 not in ('null', 'true', 'false', 'unknown') then
            raise exception 'invalid value for is filter: must be null, true, false, or unknown';
        end if;
        execute format(
            'select %L::%s %s %s',
            val_1,
            type_::text,
            case when negate then 'IS NOT' else 'IS' end,
            upper(val_2)
        ) into res;
        return res;
    end if;

    op_symbol = case
        when op = 'eq'    then '='
        when op = 'neq'   then '!='
        when op = 'lt'    then '<'
        when op = 'lte'   then '<='
        when op = 'gt'    then '>'
        when op = 'gte'   then '>='
        when op = 'in'    then '= any'
        when op = 'like'   then 'LIKE'
        when op = 'ilike'  then 'ILIKE'
        when op = 'match'  then '~'
        when op = 'imatch' then '~*'
        else null
    end;

    if op_symbol is null then
        raise exception 'unsupported equality operator: %', op::text;
    end if;

    execute format(
        'select %L::%s %s (%L::%s)',
        val_1,
        type_::text,
        op_symbol,
        val_2,
        case when op = 'in' then type_::text || '[]' else type_::text end
    ) into res;

    return case when negate then not res else res end;
end;
$$;


--
-- Name: filters_hash(realtime.user_defined_filter[]); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) RETURNS bytea
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    AS $$
  select pg_catalog.int8send(pg_catalog.hash_array_extended(filters, 0))
      || pg_catalog.int8send(pg_catalog.hash_array_extended(filters, 1))
$$;


--
-- Name: is_visible_through_filters(realtime.wal_column[], realtime.user_defined_filter[]); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
    select
        filters is null
        or array_length(filters, 1) is null
        or coalesce(
            count(col.name) = count(1)
            and sum(
                realtime.check_equality_op(
                    op:=f.op,
                    type_:=coalesce(col.type_oid::regtype, col.type_name::regtype),
                    val_1:=col.value #>> '{}',
                    val_2:=f.value,
                    negate:=coalesce(f.negate, false)
                )::int
            ) filter (where col.name is not null) = count(col.name),
            false
        )
    from
        unnest(filters) f
        left join unnest(columns) col
            on f.column_name = col.name;
$$;


--
-- Name: list_changes(name, name, integer, integer); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer) RETURNS TABLE(wal jsonb, is_rls_enabled boolean, subscription_ids uuid[], errors text[], slot_changes_count bigint)
    LANGUAGE sql
    SET log_min_messages TO 'fatal'
    AS $$
  WITH pub AS (
    SELECT
      concat_ws(
        ',',
        CASE WHEN bool_or(pubinsert) THEN 'insert' ELSE NULL END,
        CASE WHEN bool_or(pubupdate) THEN 'update' ELSE NULL END,
        CASE WHEN bool_or(pubdelete) THEN 'delete' ELSE NULL END
      ) AS w2j_actions,
      coalesce(
        string_agg(
          realtime.quote_wal2json(format('%I.%I', schemaname, tablename)::regclass),
          ','
        ) filter (WHERE ppt.tablename IS NOT NULL),
        ''
      ) AS w2j_add_tables
    FROM pg_publication pp
    LEFT JOIN pg_publication_tables ppt ON pp.pubname = ppt.pubname
    WHERE pp.pubname = publication
    GROUP BY pp.pubname
    LIMIT 1
  ),
  -- MATERIALIZED ensures pg_logical_slot_get_changes is called exactly once
  w2j AS MATERIALIZED (
    SELECT x.*, pub.w2j_add_tables
    FROM pub,
         pg_logical_slot_get_changes(
           slot_name, null, max_changes,
           'include-pk', 'true',
           'include-transaction', 'false',
           'include-timestamp', 'true',
           'include-type-oids', 'true',
           'format-version', '2',
           'actions', pub.w2j_actions,
           'add-tables', pub.w2j_add_tables
         ) x
  ),
  slot_count AS (
    SELECT count(*)::bigint AS cnt
    FROM w2j
    WHERE w2j.w2j_add_tables <> ''
  ),
  rls_filtered AS (
    SELECT xyz.wal, xyz.is_rls_enabled, xyz.subscription_ids, xyz.errors
    FROM w2j,
         realtime.apply_rls(
           wal := w2j.data::jsonb,
           max_record_bytes := max_record_bytes
         ) xyz(wal, is_rls_enabled, subscription_ids, errors)
    WHERE w2j.w2j_add_tables <> ''
      AND xyz.subscription_ids[1] IS NOT NULL
  )
  SELECT rf.wal, rf.is_rls_enabled, rf.subscription_ids, rf.errors, sc.cnt
  FROM rls_filtered rf, slot_count sc

  UNION ALL

  SELECT null, null, null, null, sc.cnt
  FROM slot_count sc
  WHERE NOT EXISTS (SELECT 1 FROM rls_filtered)
$$;


--
-- Name: list_changes_sync(name, name, integer, integer); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer) RETURNS TABLE(wal jsonb, is_rls_enabled boolean, subscription_ids uuid[], errors text[], slot_changes_count bigint)
    LANGUAGE sql
    SET log_min_messages TO 'fatal'
    AS $$
  WITH pub AS (
    SELECT
      concat_ws(
        ',',
        CASE WHEN bool_or(pubinsert) THEN 'insert' ELSE NULL END,
        CASE WHEN bool_or(pubupdate) THEN 'update' ELSE NULL END,
        CASE WHEN bool_or(pubdelete) THEN 'delete' ELSE NULL END
      ) AS w2j_actions,
      coalesce(
        string_agg(
          realtime.quote_wal2json(format('%I.%I', schemaname, tablename)::regclass),
          ','
        ) filter (WHERE ppt.tablename IS NOT NULL),
        ''
      ) AS w2j_add_tables
    FROM pg_publication pp
    LEFT JOIN pg_publication_tables ppt ON pp.pubname = ppt.pubname
    WHERE pp.pubname = publication
    GROUP BY pp.pubname
    LIMIT 1
  ),
  -- MATERIALIZED ensures the slot is read exactly once.
  consumed AS MATERIALIZED (
    SELECT x.*, pub.w2j_add_tables
    FROM pub,
         realtime.settled_changes(
           slot_name, max_changes,
           'include-pk', 'true',
           'include-transaction', 'false',
           'include-timestamp', 'true',
           'include-type-oids', 'true',
           'format-version', '2',
           'actions', pub.w2j_actions,
           'add-tables', pub.w2j_add_tables
         ) x
  ),
  slot_count AS (
    SELECT count(*)::bigint AS cnt
    FROM consumed
    WHERE consumed.w2j_add_tables <> ''
  ),
  rls_filtered AS (
    SELECT xyz.wal, xyz.is_rls_enabled, xyz.subscription_ids, xyz.errors
    FROM consumed,
         realtime.apply_rls(
           wal := consumed.data::jsonb,
           max_record_bytes := max_record_bytes
         ) xyz(wal, is_rls_enabled, subscription_ids, errors)
    WHERE consumed.w2j_add_tables <> ''
      AND xyz.subscription_ids[1] IS NOT NULL
  )
  SELECT rf.wal, rf.is_rls_enabled, rf.subscription_ids, rf.errors, sc.cnt
  FROM rls_filtered rf, slot_count sc

  UNION ALL

  SELECT null, null, null, null, sc.cnt
  FROM slot_count sc
  WHERE NOT EXISTS (SELECT 1 FROM rls_filtered)
$$;


--
-- Name: quote_wal2json(regclass); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.quote_wal2json(entity regclass) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    AS $$
  SELECT
    realtime.wal2json_escape_identifier(nsp.nspname::text)
    || '.'
    || realtime.wal2json_escape_identifier(pc.relname::text)
  FROM pg_class pc
  JOIN pg_namespace nsp ON pc.relnamespace = nsp.oid
  WHERE pc.oid = entity
$$;


--
-- Name: send(jsonb, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.send(payload jsonb, event text, topic text, private boolean DEFAULT true) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  generated_id uuid;
  final_payload jsonb;
BEGIN
  BEGIN
    generated_id := gen_random_uuid();

    -- Add the generated UUID as 'id' to object payloads that don't have one
    IF jsonb_typeof(payload) <> 'object' OR payload ? 'id' THEN
      final_payload := payload;
    ELSE
      final_payload := jsonb_set(payload, '{id}', to_jsonb(generated_id));
    END IF;

    -- Set the topic configuration
    EXECUTE format('SET LOCAL realtime.topic TO %L', topic);

    INSERT INTO realtime.messages (id, payload, event, topic, private, extension)
    VALUES (generated_id, final_payload, event, topic, private, 'broadcast');
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'WarnSendingBroadcastMessage: %', SQLERRM;
  END;
END;
$$;


--
-- Name: send_binary(bytea, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.send_binary(payload bytea, event text, topic text, private boolean DEFAULT true) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  generated_id uuid;
BEGIN
  BEGIN
    generated_id := gen_random_uuid();

    EXECUTE format('SET LOCAL realtime.topic TO %L', topic);

    INSERT INTO realtime.messages (id, binary_payload, event, topic, private, extension)
    VALUES (generated_id, payload, event, topic, private, 'broadcast');
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'WarnSendingBroadcastMessage: %', SQLERRM;
  END;
END;
$$;


--
-- Name: settled_changes(name, integer, text[]); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]) RETURNS TABLE(lsn pg_lsn, xid xid, data text)
    LANGUAGE plpgsql
    AS $$
declare
  upto pg_lsn;
  total bigint;
  xids xid[];
  starts bigint[];
  snapshot pg_snapshot;
  running_xids xid[];
  xmax_age int;
  cut bigint;
begin
  -- Each statement in a volatile function takes its own snapshot, which is what lets the
  -- check below see a writer that was still in flight when the peek ran. Under REPEATABLE
  -- READ the snapshot never advances, so a deferred change would never be released.
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'realtime.settled_changes requires READ COMMITTED';
  end if;

  -- The peek and the read below cover the same WAL, so the read cannot reach a commit the
  -- check never saw.
  upto := pg_current_wal_flush_lsn();

  -- One entry per transaction, in commit order: its xid and the position of its first
  -- change. The peek uses the caller's own options, so max_changes counts exactly what the
  -- read counts. A non-transactional logical message is emitted as soon as it is decoded,
  -- tagged with the xid of whatever transaction wrote it, so it does not mark where that
  -- transaction starts.
  select coalesce(sum(g.n), 0),
         array_agg(g.x order by g.first) filter (where g.first is not null),
         array_agg(g.first order by g.first) filter (where g.first is not null)
    into total, xids, starts
    from (
      select p.xid as x, count(*) as n,
             min(p.ord) filter (where not case
               when starts_with(p.data, '{"action":"M"') then (p.data::jsonb->>'transactional')::boolean is false
               else false
             end) as first
      from pg_logical_slot_peek_changes(slot_name, upto, max_changes, variadic opts)
           with ordinality as p(lsn, xid, data, ord)
      group by p.xid
    ) g;

  -- Nothing for the caller, but the slot still has to move past what the peek covered.
  if total = 0 then
    perform pg_replication_slot_advance(slot_name, upto);
    return;
  end if;

  if xids is not null then
    -- Taken after the peek is materialized, so a writer that was still in flight during
    -- decoding is guaranteed to show up here.
    snapshot := pg_current_snapshot();

    -- A commit record reaches the WAL before the writer leaves the proc array, so a change
    -- can be decoded while its row is invisible. apply_rls would resolve a policy against a
    -- row it cannot see and authorize it for nobody, while the read consumed it regardless.
    --
    -- xip lists transactions running when the snapshot was taken. It does not cover a writer
    -- whose xid sits at or beyond xmax, which never appears there, so the horizon is checked
    -- too. age() counts backwards from the current xid and so compares correctly across
    -- wraparound.
    select coalesce(array_agg(running.x::xid), array[]::xid[])
      into running_xids
      from pg_snapshot_xip(snapshot) running(x);
    xmax_age := age(pg_snapshot_xmax(snapshot)::xid);

    select min(u.s) into cut
      from unnest(xids, starts) as u(x, s)
      where u.x = any(running_xids) or age(u.x) <= xmax_age;
  end if;

  -- The read stops right after the commit that brings its count to upto_nchanges, so the
  -- count of changes in front of the first unsettled transaction stops it just before that
  -- transaction.
  if cut is null then
    return query
      select p.* from pg_logical_slot_get_changes(slot_name, upto, max_changes, variadic opts) p;
  elsif cut > 1 then
    return query
      select p.* from pg_logical_slot_get_changes(slot_name, upto, (cut - 1)::int, variadic opts) p;
  end if;
end;
$$;


--
-- Name: subscription_check_filters(); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.subscription_check_filters() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare
    col_names text[] = coalesce(
            array_agg(a.attname order by a.attnum),
            '{}'::text[]
        )
        from
            pg_catalog.pg_attribute a
        where
            a.attrelid = new.entity
            and a.attnum > 0
            and not a.attisdropped
            and pg_catalog.has_column_privilege(
                (new.claims ->> 'role'),
                a.attrelid,
                a.attnum,
                'SELECT'
            );
    filter realtime.user_defined_filter;
    col_type regtype;
    in_val jsonb;
    selected_col text;
begin
    for filter in select * from unnest(new.filters) loop
        if not filter.column_name = any(col_names) then
            raise exception 'invalid column for filter %', filter.column_name;
        end if;

        col_type = (
            select atttypid::regtype
            from pg_catalog.pg_attribute
            where attrelid = new.entity
                  and attname = filter.column_name
        );
        if col_type is null then
            raise exception 'failed to lookup type for column %', filter.column_name;
        end if;

        if filter.op = 'in'::realtime.equality_op then
            in_val = realtime.cast(filter.value, (col_type::text || '[]')::regtype);
            if coalesce(jsonb_array_length(in_val), 0) > 100 then
                raise exception 'too many values for `in` filter. Maximum 100';
            end if;
        elsif filter.op = 'is'::realtime.equality_op then
            -- `is` requires a keyword RHS rather than a typed literal
            if filter.value not in ('null', 'true', 'false', 'unknown') then
                raise exception 'invalid value for is filter: must be null, true, false, or unknown';
            end if;
            -- IS NULL works for any type, but IS TRUE/FALSE/UNKNOWN require a boolean
            -- operand. Reject the non-null keywords on non-boolean columns here so they
            -- don't abort apply_rls at WAL time.
            if filter.value <> 'null' and col_type <> 'boolean'::regtype then
                raise exception 'is % filter requires a boolean column, got %', filter.value, col_type::text;
            end if;
        elsif filter.op in ('like'::realtime.equality_op, 'ilike'::realtime.equality_op) then
            -- like/ilike apply the text pattern operator (~~); reject column types that
            -- have no such operator instead of failing at WAL time
            if not exists (
                select 1 from pg_catalog.pg_operator
                where oprname = '~~' and oprleft = col_type
            ) then
                raise exception 'operator % requires a text-compatible column type, got %', filter.op::text, col_type::text;
            end if;
        elsif filter.op in ('match'::realtime.equality_op, 'imatch'::realtime.equality_op) then
            -- match/imatch apply the regex operators ~ / ~*; reject column types that have
            -- no such operator (e.g. integer) instead of failing at WAL time, mirroring the
            -- like/ilike guard above.
            if not exists (
                select 1 from pg_catalog.pg_operator
                where oprname = case when filter.op = 'imatch'::realtime.equality_op then '~*' else '~' end
                  and oprleft = col_type
                  and oprright = col_type
                  and oprresult = 'boolean'::regtype
            ) then
                raise exception 'operator % requires a text-compatible column type, got %', filter.op::text, col_type::text;
            end if;
            -- validate the regex eagerly so a bad pattern is rejected here, not inside
            -- apply_rls where it would abort the WAL stream for the entity
            begin
                perform '' ~ filter.value;
            exception when others then
                raise exception 'invalid regular expression for % filter: %', filter.op::text, sqlerrm;
            end;
        else
            -- eq/neq/lt/lte/gt/gte: value must be coercable to the type
            perform realtime.cast(filter.value, col_type);
        end if;
    end loop;

    if new.selected_columns is not null then
        for selected_col in select * from unnest(new.selected_columns) loop
            if not selected_col = any(col_names) then
                raise exception 'invalid column for select %', selected_col;
            end if;
        end loop;
    end if;

    -- Apply consistent order to filters so the unique constraint can't be tricked by a
    -- different filter order. negate is part of the sort key.
    new.filters = coalesce(
        array_agg(f order by f.column_name, f.op, f.value, f.negate),
        '{}'
    ) from unnest(new.filters) f;

    -- Normalize selected_columns order so ARRAY['a','b'] and ARRAY['b','a'] are treated
    -- as the same subscription group in apply_rls. Preserve an empty array as '{}'
    -- ("primary keys only") so it stays distinct from NULL ("all columns"); array_agg
    -- over an empty set would otherwise collapse '{}' back to NULL.
    if new.selected_columns is not null then
        new.selected_columns = coalesce(
            (
                select array_agg(c order by c)
                from unnest(new.selected_columns) c
            ),
            '{}'::text[]
        );
    end if;

    return new;
end;
$$;


--
-- Name: to_regrole(text); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.to_regrole(role_name text) RETURNS regrole
    LANGUAGE sql IMMUTABLE
    AS $$ select role_name::regrole $$;


--
-- Name: topic(); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.topic() RETURNS text
    LANGUAGE sql STABLE
    AS $$
select nullif(current_setting('realtime.topic', true), '')::text;
$$;


--
-- Name: wal2json_escape_identifier(text); Type: FUNCTION; Schema: realtime; Owner: -
--

CREATE FUNCTION realtime.wal2json_escape_identifier(name text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    AS $$
  -- Prefix `\`, `,`, `.`, and any whitespace with `\`
  SELECT regexp_replace(name, '([\\,.[:space:]])', '\\\1', 'g')
$$;


--
-- Name: allow_any_operation(text[]); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.allow_any_operation(expected_operations text[]) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT CASE
      WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
      ELSE raw_operation
    END AS current_operation
    FROM current_operation
  )
  SELECT EXISTS (
    SELECT 1
    FROM normalized n
    CROSS JOIN LATERAL unnest(expected_operations) AS expected_operation
    WHERE expected_operation IS NOT NULL
      AND expected_operation <> ''
      AND n.current_operation = CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END
  );
$$;


--
-- Name: allow_only_operation(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.allow_only_operation(expected_operation text) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT
      CASE
        WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
        ELSE raw_operation
      END AS current_operation,
      CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END AS requested_operation
    FROM current_operation
  )
  SELECT CASE
    WHEN requested_operation IS NULL OR requested_operation = '' THEN FALSE
    ELSE COALESCE(current_operation = requested_operation, FALSE)
  END
  FROM normalized;
$$;


--
-- Name: can_insert_object(text, text, uuid, jsonb); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO "storage"."objects" ("bucket_id", "name", "owner", "metadata") VALUES (bucketid, name, owner, metadata);
  -- hack to rollback the successful insert
  RAISE sqlstate 'PT200' using
  message = 'ROLLBACK',
  detail = 'rollback successful insert';
END
$$;


--
-- Name: delete_lifecycle_objects(uuid[]); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) RETURNS TABLE(id uuid, is_delete_marker boolean, metadata jsonb)
    LANGUAGE plpgsql
    AS $$
DECLARE
    object_id uuid;
    deleted_row storage.objects%ROWTYPE;
    deleted_ids uuid[];
    deleted_markers boolean[];
    deleted_metadata jsonb[];
    bulk_deleted boolean := false;
BEGIN
    -- Surface pre-existing deferred violations instead of treating them as blocked rows.
    SET CONSTRAINTS ALL IMMEDIATE;
    PERFORM set_config('storage.allow_delete_query', 'true', true);

    -- One subxact keeps the subxid cache from overflowing; rows return only once it commits.
    BEGIN
        WITH deleted AS (
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = ANY(object_ids) AND object_row.archived_at IS NOT NULL
              RETURNING object_row.id, object_row.is_delete_marker, object_row.metadata
        )
        SELECT array_agg(deleted.id), array_agg(deleted.is_delete_marker), array_agg(deleted.metadata)
          INTO deleted_ids, deleted_markers, deleted_metadata
          FROM deleted;
        bulk_deleted := true;
    EXCEPTION
        WHEN OTHERS THEN
            -- User triggers may use insufficient_privilege to block a row.
            IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                RAISE;
            END IF;
    END;
    IF bulk_deleted THEN
        RETURN QUERY SELECT * FROM unnest(deleted_ids, deleted_markers, deleted_metadata);
        RETURN;
    END IF;

    FOREACH object_id IN ARRAY object_ids LOOP
        BEGIN
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = object_id AND object_row.archived_at IS NOT NULL
              RETURNING object_row.* INTO deleted_row;
            IF FOUND THEN
                id := deleted_row.id;
                is_delete_marker := deleted_row.is_delete_marker;
                metadata := deleted_row.metadata;
                RETURN NEXT;
            END IF;
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                    RAISE;
                END IF;
        END;
    END LOOP;
END;
$$;


--
-- Name: enforce_bucket_lifecycle_service_role(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_bucket_lifecycle_service_role() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
  IF current_user::text IS DISTINCT FROM TG_ARGV[0] THEN
    -- Keep this check AFTER caller RLS accepts the proposed row. The API
    -- recognizes this exact signal after rolling back its permission probe.
    RAISE EXCEPTION 'bucket control columns may only be changed by the configured storage service role'
      USING ERRCODE = 'PST01',
            SCHEMA = TG_TABLE_SCHEMA,
            TABLE = TG_TABLE_NAME,
            CONSTRAINT = TG_NAME;
  END IF;

  RETURN NULL;
END;
$$;


--
-- Name: enforce_bucket_name_length(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_bucket_name_length() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
    if length(new.name) > 100 then
        raise exception 'bucket name "%" is too long (% characters). Max is 100.', new.name, length(new.name);
    end if;
    return new;
end;
$$;


--
-- Name: enforce_versioning_status_transition(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_versioning_status_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.versioning_status = OLD.versioning_status THEN
        RETURN NEW;
    END IF;

    IF NEW.versioning_status = 'DISABLED' OR
       (OLD.versioning_status = 'DISABLED' AND NEW.versioning_status = 'SUSPENDED') THEN
        RAISE EXCEPTION 'Cannot transition bucket versioning status from % to %',
            OLD.versioning_status, NEW.versioning_status;
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: extension(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.extension(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
    _filename text;
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Get the last path segment (the actual filename)
    SELECT _parts[array_length(_parts, 1)] INTO _filename;
    -- Extract extension: reverse, split on '.', then reverse again
    RETURN reverse(split_part(reverse(_filename), '.', 1));
END
$$;


--
-- Name: filename(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.filename(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    SELECT string_to_array(name, '/') INTO _parts;
    RETURN _parts[array_length(_parts, 1)];
END
$$;


--
-- Name: foldername(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.foldername(name text) RETURNS text[]
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Return everything except the last segment
    RETURN _parts[1 : array_length(_parts,1) - 1];
END
$$;


--
-- Name: get_common_prefix(text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE
    WHEN p_delimiter <> ''
         AND position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1)) > 0
    THEN left(
        p_key,
        length(p_prefix)
            + position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1))
            + length(p_delimiter) - 1
    )
    ELSE NULL
END;
$$;


--
-- Name: get_size_by_bucket(text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.get_size_by_bucket(noncurrent_versions text DEFAULT 'include'::text, delete_markers text DEFAULT 'include'::text) RETURNS TABLE(size bigint, bucket_id text)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'include');
    delete_markers := COALESCE(delete_markers, 'include');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'include';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'include';
    END IF;

    return query
        select sum((metadata->>'size')::bigint)::bigint as size, obj.bucket_id
        from "storage".objects as obj
        where (noncurrent_versions != 'exclude' OR obj.archived_at IS NULL)
          and (noncurrent_versions != 'only' OR obj.archived_at IS NOT NULL)
          and (delete_markers != 'exclude' OR NOT obj.is_delete_marker)
          and (delete_markers != 'only' OR obj.is_delete_marker)
        group by obj.bucket_id;
END
$$;


--
-- Name: list_multipart_uploads_with_delimiter(text, text, text, integer, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, next_key_token text DEFAULT ''::text, next_upload_token text DEFAULT ''::text, raw_prefix_param text DEFAULT NULL::text) RETURNS TABLE(key text, id text, created_at timestamp with time zone)
    LANGUAGE sql STABLE
    AS $_$
WITH candidates AS (
    SELECT
        upload.key AS object_key,
        CASE
            WHEN position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0
            THEN left(
                upload.key,
                length(coalesce($7, $2))
                    + position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1))
                    + length($3) - 1
            )
            ELSE upload.key
        END AS result_key,
        upload.id,
        upload.created_at,
        position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0 AS is_common_prefix
    FROM storage.s3_multipart_uploads AS upload
    WHERE upload.bucket_id = $1
      AND upload.key COLLATE "C" LIKE $2 || '%'
), filtered AS (
    SELECT candidate.*
    FROM candidates AS candidate
    WHERE $5 = ''
       OR candidate.result_key COLLATE "C" > $5
       OR (
           candidate.result_key COLLATE "C" = $5
           AND NOT candidate.is_common_prefix
           AND $6 <> ''
           -- A completed or aborted marker repeats the remaining same-key uploads.
           AND COALESCE(
               (candidate.created_at, candidate.id COLLATE "C") > (
                   SELECT marker.created_at, marker.id COLLATE "C"
                   FROM storage.s3_multipart_uploads AS marker
                   WHERE marker.bucket_id = $1
                     AND marker.key COLLATE "C" = $5
                     AND marker.id = $6
               ),
               TRUE
           )
       )
), ranked AS (
    SELECT
        filtered.*,
        row_number() OVER (
            PARTITION BY filtered.result_key COLLATE "C"
            ORDER BY filtered.created_at, filtered.id COLLATE "C"
        ) AS prefix_rank
    FROM filtered
)
SELECT ranked.result_key, ranked.id, ranked.created_at
FROM ranked
WHERE NOT ranked.is_common_prefix OR ranked.prefix_rank = 1
ORDER BY ranked.result_key COLLATE "C", ranked.created_at, ranked.id COLLATE "C"
LIMIT $4;
$_$;


--
-- Name: list_objects_with_delimiter(text, text, text, integer, text, text, text, text, text, timestamp with time zone, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, start_after text DEFAULT ''::text, next_token text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, next_token_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, next_token_version text DEFAULT ''::text) RETURNS TABLE(name text, id uuid, metadata jsonb, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;

    -- Configuration
    v_is_asc BOOLEAN;
    v_prefix TEXT;
    v_start TEXT;
    v_start_relative TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;

    -- true when noncurrent_versions can return >1 row per name; keeps them
    -- ordered most-recent-first and lets pagination resume mid-key
    v_multi_row BOOLEAN;
    v_name_order TEXT;
    v_exact_range_predicate TEXT;
    v_strict_range_predicate TEXT;
    v_inclusive_range_predicate TEXT;

    -- Seek state for the current name. archived_at is normalized to JavaScript's
    -- millisecond precision and version breaks ties within the same millisecond.
    -- Current rows use 'infinity'; NULL means no tiebreak has been established.
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_cursor_is_folder BOOLEAN;
    v_count INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_batch_query_strict TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_is_asc := lower(coalesce(sort_order, 'asc')) = 'asc';
    v_prefix := coalesce(prefix_param, '');
    v_start := CASE WHEN coalesce(next_token, '') <> '' THEN next_token ELSE coalesce(start_after, '') END;
    v_file_batch_size := LEAST(GREATEST(max_keys * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');
    v_name_order := CASE WHEN v_is_asc THEN 'ASC' ELSE 'DESC' END;

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Calculate upper bound for prefix filtering (bytewise, using COLLATE "C")
    IF v_prefix = '' THEN
        v_upper_bound := NULL;
    ELSE
        v_upper_bound := left(v_prefix, -1) || chr(ascii(right(v_prefix, 1)) + 1);
    END IF;

    -- Keep caller-provided cursors inside the requested prefix range.
    IF v_start <> '' AND v_upper_bound IS NOT NULL THEN
        IF v_is_asc THEN
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                v_start := '';
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                RETURN;
            END IF;
        ELSE
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                RETURN;
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                v_start := '';
            END IF;
        END IF;
    END IF;

    v_start_relative := substring(v_start FROM length(v_prefix) + 1);

    -- Direction affects only the indexed name range and its ordering. Cursor
    -- state transitions and within-key version ordering stay shared.
    IF v_is_asc THEN
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" > $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" >= $2';
        IF v_upper_bound IS NOT NULL THEN
            v_exact_range_predicate := 'o.name COLLATE "C" < $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" < $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" < $3';
        END IF;
    ELSE
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" < $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" < $2';
        IF v_prefix <> '' THEN
            v_exact_range_predicate := 'o.name COLLATE "C" >= $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" >= $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" >= $3';
        END IF;
    END IF;

    -- Build batch query (dynamic SQL - called infrequently, amortized over many rows)
    -- The multi-row order matches the externally serialized cursor exactly:
    -- archived_at at millisecond precision, then version as the final tiebreak.
    --
    -- When v_multi_row, the seek is a keyset tuple comparison ("name > $2 OR
    -- (name = $2 AND tiebreak)") - Postgres won't split that OR into indexable
    -- form (confirmed even with fully literal values), so as one WHERE clause
    -- it forces a full bucket scan filtered row-by-row. Splitting it into two
    -- independently-indexable branches (exact name match with the tiebreak
    -- filter, vs. strictly-past names) combined with UNION ALL lets each
    -- branch keep name as a real index condition; the outer ORDER BY/LIMIT
    -- re-merges them into the same page the single query used to produce.
    IF v_multi_row THEN
        v_batch_query := format(
            $sql$
            SELECT *
            FROM (
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND o.name COLLATE "C" = $2
                      AND %s
                      AND NOT $7::boolean
                      AND (
                          $5::timestamptz IS NULL
                          OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < $5
                          OR (
                              COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = $5
                              AND COALESCE(o.version, '') > $6
                          )
                      )
                      %s
                    ORDER BY
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
                UNION ALL
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND %s
                      %s
                    ORDER BY
                        o.name COLLATE "C" %s,
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
            ) sub
            ORDER BY
                sub.name COLLATE "C" %s,
                COALESCE(date_trunc('milliseconds', sub.archived_at), 'infinity'::timestamptz) DESC,
                COALESCE(sub.version, '') ASC
            LIMIT $4
            $sql$,
            v_exact_range_predicate,
            v_version_filter,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order,
            v_name_order
        );
    ELSE
        v_batch_query := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_inclusive_range_predicate,
            v_version_filter,
            v_name_order
        );

        -- Strict counterpart of the query above: used once the single-row
        -- ASC batch advance (below) has left v_next_seek pointing at the
        -- last row already emitted, so an inclusive predicate would
        -- re-match it forever. Only single-row mode ever sets strict mode,
        -- so this variant is never needed when v_multi_row.
        v_batch_query_strict := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order
        );
    END IF;

    -- The static peek predicates cannot use the partial delete-marker index
    -- once PL/pgSQL switches to a generic plan because whether
    -- is_delete_marker is required remains parameter-dependent. Reuse the
    -- already-specialized batch query with a one-row limit for this sparse
    -- filter so the plan sees a literal `o.is_delete_marker` predicate.
    IF delete_markers = 'only' THEN
        v_delete_marker_peek_query :=
            'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        IF NOT v_multi_row THEN
            v_delete_marker_peek_query_strict :=
                'SELECT marker_page.name FROM (' || v_batch_query_strict || ') marker_page LIMIT 1';
        END IF;
    END IF;

    -- ========================================================================
    -- SEEK INITIALIZATION: Determine starting position
    -- ========================================================================
    IF v_start = '' THEN
        IF v_is_asc THEN
            v_next_seek := v_prefix;
        ELSE
            -- DESC without cursor performs one specialized initial seek so
            -- partial current-version and delete-marker indexes remain available.
            EXECUTE format(
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY o.name COLLATE "C" DESC LIMIT 1',
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND o.name COLLATE "C" >= $2 AND o.name COLLATE "C" < $3'
                    ELSE ''
                END,
                v_version_filter
            )
            INTO v_next_seek
            USING _bucket_id, v_prefix, v_upper_bound;

            IF v_next_seek IS NOT NULL THEN
                v_next_seek := v_next_seek || delimiter_param;
            ELSE
                RETURN;
            END IF;
        END IF;
    ELSE
        -- Folder continuation tokens retain their trailing delimiter. A
        -- delimiter-less startAfter is always a literal key boundary.
        v_cursor_is_folder := delimiter_param <> ''
            AND v_start_relative <> ''
            AND right(v_start_relative, length(delimiter_param)) = delimiter_param;

        IF v_cursor_is_folder THEN
            v_next_seek := CASE
                WHEN right(v_start, length(delimiter_param)) = delimiter_param
                    THEN v_start
                ELSE v_start || delimiter_param
            END;
            IF v_is_asc THEN
                v_next_seek := left(v_next_seek, -1)
                    || chr(ascii(right(v_next_seek, 1)) + 1);
            END IF;
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- leaf object: when v_multi_row, stay on v_start with the
            -- caller-supplied tiebreak so a page boundary mid-key resumes
            -- that key's remaining rows instead of skipping them. Truncate
            -- to milliseconds like every other v_next_seek_at assignment -
            -- harmless today since object.ts's cursor always round-trips
            -- through JS Date first, but this shouldn't rely on that.
            IF v_multi_row THEN
                v_next_seek := v_start;
                v_next_seek_at := date_trunc('milliseconds', next_token_archived_at);
                v_next_seek_version := coalesce(next_token_version, '');
                v_next_seek_strict := coalesce(next_token, '') = '';
            ELSIF v_is_asc THEN
                v_next_seek := v_start;
                v_next_seek_strict := true;
            ELSE
                v_next_seek := v_start;
            END IF;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= max_keys;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;

        -- STEP 1: PEEK using STATIC SQL (plan cached, very fast)
        -- v_multi_row is branched here (rather than folded into the WHERE
        -- clause as a bound parameter) so each concrete query keeps an
        -- unconditional seek predicate - once PL/pgSQL switches to its
        -- cached generic plan (after 5 calls), a parameter-gated
        -- "(NOT v_multi_row AND name >= $x) OR (v_multi_row AND ...)"
        -- predicate stops the planner from using name as an index
        -- condition at all, degrading every subsequent peek to a full
        -- index scan filtered row-by-row instead of a bounded range scan.
        -- v_multi_row's seek predicate is a keyset tuple comparison
        -- ("name > x OR (name = x AND tiebreak)") - Postgres does not
        -- split this OR into indexable form even with fully literal
        -- values, so it falls back to a full scan filtered row-by-row.
        -- Splitting it into two independently-indexable branches (exact
        -- name match with the tiebreak filter, vs. strictly-past name)
        -- combined with UNION ALL lets each branch keep name as a real
        -- index condition; the outer ORDER BY/LIMIT picks whichever of
        -- the (at most 2) rows sorts first.
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING _bucket_id, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END,
                    1, v_next_seek_at, v_next_seek_version, v_next_seek_strict;
        ELSIF v_multi_row THEN
            IF v_is_asc THEN
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" < v_upper_bound
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek AND o.name COLLATE "C" < v_upper_bound
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" >= v_prefix
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek AND o.name COLLATE "C" >= v_prefix
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        ELSE
            -- Single-row mode is always noncurrent_versions='exclude'. Keep
            -- this predicate literal so generic plans use the current index.
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.name COLLATE "C" >= v_prefix
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(v_peek_name, v_prefix, delimiter_param);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Emit and skip to next folder (no heap access needed)
            name := v_common_prefix;
            id := NULL;
            updated_at := NULL;
            created_at := NULL;
            last_accessed_at := NULL;
            metadata := NULL;
            version := NULL;
            archived_at := NULL;
            is_delete_marker := NULL;
            is_versioned := NULL;
            RETURN NEXT;
            v_count := v_count + 1;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := left(v_common_prefix, -1)
                    || chr(ascii(right(v_common_prefix, 1)) + 1);
            ELSE
                v_next_seek := v_common_prefix;
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row THEN v_batch_query_strict ELSE v_batch_query END
                USING _bucket_id, v_next_seek,
                CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END, v_file_batch_size, v_next_seek_at, v_next_seek_version,
                v_next_seek_strict
            LOOP
                v_common_prefix := storage.get_common_prefix(v_current.name, v_prefix, delimiter_param);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN v_current.name
                        ELSE v_current.name || delimiter_param
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Emit file
                name := v_current.name;
                id := v_current.id;
                updated_at := v_current.updated_at;
                created_at := v_current.created_at;
                last_accessed_at := v_current.last_accessed_at;
                metadata := v_current.metadata;
                version := v_current.version;
                archived_at := v_current.archived_at;
                is_delete_marker := v_current.is_delete_marker;
                is_versioned := v_current.is_versioned;
                RETURN NEXT;
                v_count := v_count + 1;

                -- when v_multi_row, stay on this name and record its
                -- archived_at as the new tiebreak so remaining rows for the
                -- same key are picked up before moving to the next name
                IF v_multi_row THEN
                    v_next_seek := v_current.name;
                    v_next_seek_at := COALESCE(date_trunc('milliseconds', v_current.archived_at), 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                    v_next_seek_strict := false;
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor
                    -- would skip a real key like `name || '!'` (or any
                    -- character sorting below the delimiter), which sorts
                    -- between `name` and `name || delimiter`. Track the real
                    -- name and mark the next comparison strict instead.
                    v_next_seek := v_current.name;
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := v_current.name;
                END IF;

                EXIT WHEN v_count >= max_keys;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.list_objects_with_delimiter made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


--
-- Name: operation(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.operation() RETURNS text
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    RETURN current_setting('storage.operation', true);
END;
$$;


--
-- Name: protect_active_lifecycle_states(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_active_lifecycle_states() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM storage.bucket_lifecycle_states
        WHERE bucket_id = OLD.id
          AND NOT (
              continuation IS NULL
              OR (continuation @> '{"continuationVersion": 1}' AND continuation #> '{batch,inFlight}' IS NULL)
          )
    ) THEN
        RAISE EXCEPTION 'update or delete on table "buckets" violates foreign key constraint "bucket_lifecycle_states_bucket_id_fkey" on table "bucket_lifecycle_states"'
            USING ERRCODE = 'foreign_key_violation',
                  DETAIL = format('Key (id)=(%s) is still referenced from table "bucket_lifecycle_states".', OLD.id),
                  SCHEMA = 'storage',
                  TABLE = 'bucket_lifecycle_states',
                  CONSTRAINT = 'bucket_lifecycle_states_bucket_id_fkey';
    END IF;
    RETURN OLD;
END;
$$;


--
-- Name: protect_bucket_control_columns(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_bucket_control_columns() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
  configuration_changed boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.lifecycle_configuration IS NOT NULL
       OR NEW.lifecycle_configuration_generation IS NOT NULL THEN
      IF NOT pg_has_role(current_user, TG_ARGV[0], 'MEMBER') THEN
        RAISE EXCEPTION 'only members of the configured storage service role may insert lifecycle policy state'
          USING ERRCODE = '42501',
                HINT = format(
                  'Insert with both lifecycle columns NULL and configure lifecycle through the Storage API afterward, or insert as a member of %I.',
                  TG_ARGV[0]
                );
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  configuration_changed =
    OLD.lifecycle_configuration IS DISTINCT FROM NEW.lifecycle_configuration
    OR OLD.lifecycle_configuration_generation IS DISTINCT FROM NEW.lifecycle_configuration_generation;

  IF NOT configuration_changed THEN
    RETURN NEW;
  END IF;

  IF NEW.type IS DISTINCT FROM 'STANDARD' THEN
    RAISE EXCEPTION 'bucket versioning and lifecycle controls require a Standard bucket'
      USING ERRCODE = '0A000';
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     AND NEW.lifecycle_configuration_generation IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     OR NEW.lifecycle_configuration_generation IS NULL
     OR OLD.lifecycle_configuration IS NOT DISTINCT FROM NEW.lifecycle_configuration
     OR OLD.lifecycle_configuration_generation IS NOT DISTINCT FROM NEW.lifecycle_configuration_generation THEN
    RAISE EXCEPTION 'a changed lifecycle policy requires a new non-null generation'
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: protect_delete(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if storage.allow_delete_query is set to 'true'
    IF COALESCE(current_setting('storage.allow_delete_query', true), 'false') != 'true' THEN
        RAISE EXCEPTION 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'
            USING HINT = 'This prevents accidental data loss from orphaned objects.',
                  ERRCODE = '42501';
    END IF;
    RETURN NULL;
END;
$$;


--
-- Name: reconcile_lifecycle_state(text, boolean); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
    bucket storage.buckets%ROWTYPE;
    active boolean;
    idle boolean;
    state_generation uuid;
BEGIN
    SELECT * INTO bucket FROM storage.buckets WHERE id = target_bucket_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN
        RETURN;
    END IF;

    SELECT continuation IS NULL OR (
               continuation @> '{"continuationVersion": 1}'
               AND continuation #> '{batch,inFlight}' IS NULL
           ), generation
    INTO idle, state_generation
    FROM storage.bucket_lifecycle_states
    WHERE bucket_id = target_bucket_id
    FOR UPDATE;

    IF bucket.lifecycle_configuration IS NULL THEN
        DELETE FROM storage.bucket_lifecycle_states
        WHERE bucket_id = target_bucket_id
          AND idle IS TRUE;

        UPDATE storage.bucket_lifecycle_states
        SET next_run_at = clock_timestamp(), updated_at = clock_timestamp()
        WHERE bucket_id = target_bucket_id
          AND idle IS NOT TRUE;
        RETURN;
    END IF;

    active := bucket.versioning_status <> 'DISABLED'
        AND bucket.lifecycle_configuration @> '{"rules":[{"status":"Enabled"}]}'::jsonb;

    -- The state row records the generation it was reconciled with so callers need not detect
    -- policy changes. Rows without a recorded generation keep their work.
    policy_changed := policy_changed OR (
        state_generation IS NOT NULL AND state_generation <> bucket.lifecycle_configuration_generation
    );

    INSERT INTO storage.bucket_lifecycle_states AS state (bucket_id, generation, next_run_at)
    VALUES (bucket.id, bucket.lifecycle_configuration_generation, CASE WHEN active THEN clock_timestamp() END)
    ON CONFLICT (bucket_id) DO UPDATE
    SET next_run_at = CASE
            WHEN policy_changed THEN
                CASE WHEN active OR idle IS NOT TRUE THEN clock_timestamp() END
            ELSE EXCLUDED.next_run_at
        END,
        generation = EXCLUDED.generation,
        claim_id = CASE WHEN policy_changed AND idle IS TRUE
                        THEN NULL ELSE state.claim_id END,
        claim_until = CASE WHEN policy_changed AND idle IS TRUE
                           THEN NULL ELSE state.claim_until END,
        continuation = CASE WHEN policy_changed AND idle IS TRUE
                            THEN NULL ELSE state.continuation END,
        failure_count = CASE WHEN policy_changed AND idle IS TRUE
                             THEN 0 ELSE state.failure_count END,
        last_error = CASE WHEN policy_changed AND idle IS TRUE
                          THEN NULL ELSE state.last_error END,
        updated_at = clock_timestamp()
    WHERE policy_changed OR (state.next_run_at IS NULL AND EXCLUDED.next_run_at IS NOT NULL);
END;
$$;


--
-- Name: search(text, text, integer, integer, integer, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search(prefix text, bucketname text, limits integer DEFAULT 100, levels integer DEFAULT 1, offsets integer DEFAULT 0, search text DEFAULT ''::text, sortcolumn text DEFAULT 'name'::text, sortorder text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text) RETURNS TABLE(name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;
    v_delimiter CONSTANT TEXT := '/';

    -- Configuration
    v_limit INT;
    v_prefix TEXT;
    v_prefix_lower TEXT;
    v_prefix_len INT;
    v_prefix_start INT;
    v_combined_levels INT;
    v_is_asc BOOLEAN;
    v_order_by TEXT;
    v_sort_order TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;
    v_multi_row BOOLEAN;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

    -- Seek state
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_count INT := 0;
    v_skipped INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;
    v_previous_skipped INT;
BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_limit := LEAST(coalesce(limits, 100), 1500);
    v_prefix := coalesce(prefix, '') || coalesce(search, '');
    v_prefix_lower := lower(v_prefix);
    v_prefix_len := length(coalesce(prefix, ''));
    v_prefix_start := coalesce(array_length(string_to_array(coalesce(prefix, ''), v_delimiter), 1), 1);
    v_combined_levels := coalesce(array_length(string_to_array(v_prefix, v_delimiter), 1), 1);
    v_is_asc := lower(coalesce(sortorder, 'asc')) = 'asc';
    v_file_batch_size := LEAST(GREATEST(v_limit * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Validate sort column
    CASE lower(coalesce(sortcolumn, 'name'))
        WHEN 'name' THEN v_order_by := 'name';
        WHEN 'updated_at' THEN v_order_by := 'updated_at';
        WHEN 'created_at' THEN v_order_by := 'created_at';
        WHEN 'last_accessed_at' THEN v_order_by := 'last_accessed_at';
        ELSE v_order_by := 'name';
    END CASE;

    v_sort_order := CASE WHEN v_is_asc THEN 'asc' ELSE 'desc' END;

    -- ========================================================================
    -- NON-NAME SORTING: Use path_tokens approach
    -- ========================================================================
    IF v_order_by != 'name' THEN
        RETURN QUERY EXECUTE format(
            $sql$
            WITH folders AS (
                SELECT array_to_string(path_tokens[$1:$2], '/') AS folder
                FROM storage.objects
                WHERE objects.name ILIKE $3 || '%%'
                  AND bucket_id = $4
                  AND array_length(objects.path_tokens, 1) <> $2
                  AND ($7 != 'exclude' OR objects.archived_at IS NULL)
                  AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
                  AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
                  AND ($8 != 'only' OR objects.is_delete_marker)
                GROUP BY folder
                ORDER BY folder %s
            )
            (SELECT folder AS "name",
                   NULL::uuid AS id,
                   NULL::timestamptz AS updated_at,
                   NULL::timestamptz AS created_at,
                   NULL::timestamptz AS last_accessed_at,
                   NULL::jsonb AS metadata,
                   NULL::text AS version,
                   NULL::timestamptz AS archived_at,
                   NULL::boolean AS is_delete_marker,
                   NULL::boolean AS is_versioned FROM folders)
            UNION ALL
            (SELECT array_to_string(path_tokens[$1:$2], '/') AS "name",
                   id, updated_at, created_at, last_accessed_at, metadata,
                   version, archived_at, is_delete_marker, is_versioned
             FROM storage.objects
             WHERE objects.name ILIKE $3 || '%%'
               AND bucket_id = $4
               AND array_length(objects.path_tokens, 1) = $2
               AND ($7 != 'exclude' OR objects.archived_at IS NULL)
               AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
               AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
               AND ($8 != 'only' OR objects.is_delete_marker)
             -- name, then version, as tiebreaks so two versions of the same
             -- key tying on the sort column still sort deterministically
             ORDER BY %I %s, name COLLATE "C" %s, COALESCE(version, '') %s)
            LIMIT $5 OFFSET $6
            $sql$, v_sort_order, v_order_by, v_sort_order, v_sort_order, v_sort_order
        ) USING v_prefix_start, v_combined_levels, v_prefix, bucketname, v_limit, offsets, noncurrent_versions, delete_markers;
        RETURN;
    END IF;

    -- ========================================================================
    -- NAME SORTING: Hybrid skip-scan with batch optimization
    -- ========================================================================

    -- Calculate upper bound for prefix filtering
    IF v_prefix_lower = '' THEN
        v_upper_bound := NULL;
    ELSIF right(v_prefix_lower, 1) = v_delimiter THEN
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(v_delimiter) + 1);
    ELSE
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(right(v_prefix_lower, 1)) + 1);
    END IF;

    -- Build a resume-safe batch query. The exact-name branch returns remaining
    -- versions after the current (archived_at, version) boundary; the strict
    -- name branch returns subsequent keys. UNION ALL keeps both predicates
    -- independently indexable.
    IF v_is_asc THEN
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2 AND lower(o.name) COLLATE "C" < $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    ELSE
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2 AND lower(o.name) COLLATE "C" >= $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    END IF;

    -- Keep the delete-marker predicate literal so the cached generic
    -- plan can use idx_objects_delete_markers during the main-loop peek.
    IF delete_markers = 'only' THEN
        IF v_multi_row THEN
            v_delete_marker_peek_query :=
                'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        ELSIF v_is_asc THEN
            -- Two separate literal query strings, not one gated by a bound
            -- boolean: folding "$n AND op1 OR NOT $n AND op2" into a single
            -- query defeats the generic plan's ability to push either
            -- comparison into the index. Branching in PL/pgSQL control flow
            -- instead keeps each query's index condition intact.
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" >= $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
            -- Strict variant: used once the single-row ASC batch advance
            -- (below) has left v_next_seek pointing at the last row already
            -- emitted, so a plain >= would re-match it forever.
            v_delete_marker_peek_query_strict :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" > $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
        ELSE
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" < $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" >= $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1';
        END IF;
    END IF;

    -- Initialize seek position
    IF v_is_asc THEN
        v_next_seek := v_prefix_lower;
    ELSE
        -- DESC performs one specialized initial seek so partial current-version
        -- and delete-marker indexes remain available.
        EXECUTE format(
            'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1',
            CASE WHEN v_upper_bound IS NOT NULL
                THEN ' AND lower(o.name) COLLATE "C" >= $2 AND lower(o.name) COLLATE "C" < $3'
                ELSE ''
            END,
            v_version_filter
        )
        INTO v_peek_name
        USING bucketname, v_prefix_lower, v_upper_bound;

        IF v_peek_name IS NOT NULL THEN
            v_next_seek := lower(v_peek_name) || v_delimiter;
        ELSE
            RETURN;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch and
    -- the delete-marker-only path
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= v_limit;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;
        v_previous_skipped := v_skipped;

        -- STEP 1: PEEK
        v_peek_name := NULL;
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END,
                    1, v_next_seek_at, v_next_seek_version;
        ELSIF v_multi_row AND v_next_seek_at IS NOT NULL THEN
            SELECT o.name INTO v_peek_name
            FROM storage.objects o
            WHERE o.bucket_id = bucketname
              AND lower(o.name) COLLATE "C" = v_next_seek
              AND (COALESCE(o.archived_at, 'infinity'::timestamptz) < v_next_seek_at
                   OR (COALESCE(o.archived_at, 'infinity'::timestamptz) = v_next_seek_at
                       AND COALESCE(o.version, '') > v_next_seek_version))
              AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
              AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
              AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
              AND (delete_markers != 'only' OR o.is_delete_marker)
            ORDER BY COALESCE(o.archived_at, 'infinity'::timestamptz) DESC,
                     COALESCE(o.version, '') ASC
            LIMIT 1;

            -- The current key is exhausted. Clear its version boundary and
            -- make the following ASC name peek strict. Appending '/' is not a
            -- valid lexical successor because keys ending in characters such
            -- as '!' sort between the exhausted name and name || '/'.
            IF v_peek_name IS NULL THEN
                IF v_is_asc THEN
                    v_next_seek_strict := true;
                END IF;
                v_next_seek_at := NULL;
                v_next_seek_version := '';
            END IF;
        END IF;

        -- Single-row mode is always noncurrent_versions='exclude'. Keep the
        -- current-row predicate literal so generic plans use the current index.
        IF delete_markers != 'only' AND v_peek_name IS NULL AND NOT v_multi_row THEN
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL AND v_is_asc THEN
            IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_next_seek_strict THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL THEN
            IF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- If the peek landed on a different key than we were tracking, any
        -- version boundary belongs to the OLD key and must not leak into the
        -- new one - e.g. the deleteMarkers='only' peek doesn't know or care
        -- whether it's continuing the same key or jumping to a new one, so
        -- it never clears these itself.
        IF lower(v_peek_name) IS DISTINCT FROM v_next_seek THEN
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        END IF;

        -- The peek is authoritative for the next key to process. This is
        -- especially important after exhausting a multi-version key: the
        -- version boundary has been cleared, so executing the batch against
        -- a stale v_next_seek would replay every version of that old key.
        v_next_seek := lower(v_peek_name);
        v_next_seek_strict := false;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(lower(v_peek_name), v_prefix_lower, v_delimiter);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Handle offset, emit if needed, skip to next folder
            IF v_skipped < offsets THEN
                v_skipped := v_skipped + 1;
            ELSE
                name := substring(rtrim(storage.get_common_prefix(v_peek_name, v_prefix, v_delimiter), v_delimiter) from v_prefix_len + 1);
                id := NULL;
                updated_at := NULL;
                created_at := NULL;
                last_accessed_at := NULL;
                metadata := NULL;
                version := NULL;
                archived_at := NULL;
                is_delete_marker := NULL;
                is_versioned := NULL;
                RETURN NEXT;
                v_count := v_count + 1;
            END IF;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := lower(left(v_common_prefix, -1)) || chr(ascii(v_delimiter) + 1);
            ELSE
                v_next_seek := lower(v_common_prefix);
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix_lower is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE v_batch_query
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END, v_file_batch_size,
                    v_next_seek_at, v_next_seek_version
            LOOP
                v_common_prefix := storage.get_common_prefix(lower(v_current.name), v_prefix_lower, v_delimiter);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too - it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN lower(v_current.name)
                        ELSE lower(v_current.name) || v_delimiter
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Handle offset skipping
                IF v_skipped < offsets THEN
                    v_skipped := v_skipped + 1;
                ELSE
                    -- Emit file
                    name := substring(v_current.name from v_prefix_len + 1);
                    id := v_current.id;
                    updated_at := v_current.updated_at;
                    created_at := v_current.created_at;
                    last_accessed_at := v_current.last_accessed_at;
                    metadata := v_current.metadata;
                    version := v_current.version;
                    archived_at := v_current.archived_at;
                    is_delete_marker := v_current.is_delete_marker;
                    is_versioned := v_current.is_versioned;
                    RETURN NEXT;
                    v_count := v_count + 1;
                END IF;

                -- Multi-row mode must remain on this key until all of its
                -- versions have crossed the internal batch boundary.
                IF v_multi_row THEN
                    v_next_seek := lower(v_current.name);
                    v_next_seek_at := COALESCE(v_current.archived_at, 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor would
                    -- skip a real key like `name || '!'` (or any character
                    -- sorting below the delimiter), which sorts between `name`
                    -- and `name || delimiter`. Track the real name and mark the
                    -- next comparison strict instead - same fix as the
                    -- exhausted-key case above.
                    v_next_seek := lower(v_current.name);
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := lower(v_current.name);
                END IF;

                EXIT WHEN v_count >= v_limit;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_skipped = v_previous_skipped
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.search made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


--
-- Name: search_by_timestamp(text, text, integer, integer, text, text, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, p_start_after_version text DEFAULT ''::text) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_cursor_op text;
    v_query text;
    v_prefix text;
    v_prefix_pattern text;
    v_sort_order text;
    v_sort_column text;
    v_version_tiebreak text;
BEGIN
    v_prefix := coalesce(p_prefix, '');
    -- Keep the raw prefix for common-prefix calculations and escape only LIKE metacharacters.
    v_prefix_pattern := replace(v_prefix, chr(92), chr(92) || chr(92));
    v_prefix_pattern := replace(v_prefix_pattern, '%', chr(92) || '%');
    v_prefix_pattern := replace(v_prefix_pattern, '_', chr(92) || '_');

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    -- $9 is only populated in multi-row mode; it's always '' otherwise, so
    -- only use each row's real version as a tiebreak in multi-row mode.
    v_version_tiebreak := CASE WHEN noncurrent_versions IN ('only', 'include') THEN 'COALESCE(version, '''')' ELSE '''''' END;

    -- Defense-in-depth: this function is independently reachable and must
    -- not trust p_sort_order/p_sort_column to already be validated by a
    -- caller. Normalize to the same strict allow-list storage.search_v2
    -- uses before interpolating anything into dynamic SQL below.
    v_sort_order := lower(coalesce(p_sort_order, 'asc'));
    IF v_sort_order NOT IN ('asc', 'desc') THEN
        v_sort_order := 'asc';
    END IF;

    v_sort_column := lower(coalesce(p_sort_column, 'updated_at'));
    IF v_sort_column NOT IN ('updated_at', 'created_at') THEN
        v_sort_column := 'updated_at';
    END IF;

    IF v_sort_order = 'asc' THEN
        v_cursor_op := '>';
    ELSE
        v_cursor_op := '<';
    END IF;

    v_query := format($sql$
        WITH raw_objects AS (
            SELECT
                o.name AS obj_name,
                o.id AS obj_id,
                o.updated_at AS obj_updated_at,
                o.created_at AS obj_created_at,
                o.last_accessed_at AS obj_last_accessed_at,
                o.metadata AS obj_metadata,
                o.version AS obj_version,
                o.archived_at AS obj_archived_at,
                o.is_delete_marker AS obj_is_delete_marker,
                o.is_versioned AS obj_is_versioned,
                storage.get_common_prefix(o.name, $1, '/') AS common_prefix
            FROM storage.objects o
            WHERE o.bucket_id = $2
              AND o.name COLLATE "C" LIKE $10 || '%%'
              AND ($7 != 'exclude' OR o.archived_at IS NULL)
              AND ($7 != 'only' OR o.archived_at IS NOT NULL)
              AND ($8 != 'exclude' OR NOT o.is_delete_marker)
              AND ($8 != 'only' OR o.is_delete_marker)
        ),
        -- Aggregate common prefixes (folders)
        -- Both created_at and updated_at use MIN(obj_created_at) to match the old prefixes table behavior
        aggregated_prefixes AS (
            SELECT
                common_prefix AS name,
                NULL::uuid AS id,
                MIN(obj_created_at) AS updated_at,
                MIN(obj_created_at) AS created_at,
                NULL::timestamptz AS last_accessed_at,
                NULL::jsonb AS metadata,
                NULL::text AS version,
                NULL::timestamptz AS archived_at,
                NULL::boolean AS is_delete_marker,
                NULL::boolean AS is_versioned,
                TRUE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NOT NULL
            GROUP BY common_prefix
        ),
        leaf_objects AS (
            SELECT
                obj_name AS name,
                obj_id AS id,
                obj_updated_at AS updated_at,
                obj_created_at AS created_at,
                obj_last_accessed_at AS last_accessed_at,
                obj_metadata AS metadata,
                obj_version AS version,
                obj_archived_at AS archived_at,
                obj_is_delete_marker AS is_delete_marker,
                obj_is_versioned AS is_versioned,
                FALSE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NULL
        ),
        combined AS (
            SELECT * FROM aggregated_prefixes
            UNION ALL
            SELECT * FROM leaf_objects
        ),
        filtered AS (
            SELECT *
            FROM combined
            WHERE (
                $5 = ''
                OR ROW(
                    COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz),
                    name COLLATE "C",
                    %s
                ) %s ROW(
                    -- truncated the same way as the stored value above
                    date_trunc('milliseconds', COALESCE(NULLIF($6, '')::timestamptz, 'epoch'::timestamptz)),
                    $5,
                    $9
                )
            )
        )
        SELECT
            split_part(name, '/', $3) AS key,
            name,
            id,
            updated_at,
            created_at,
            last_accessed_at,
            metadata,
            version,
            archived_at,
            is_delete_marker,
            is_versioned
        FROM filtered
        ORDER BY
            COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz) %s,
            name COLLATE "C" %s,
            COALESCE(version, '') %s
        LIMIT $4
    $sql$,
        v_sort_column,
        v_version_tiebreak,
        v_cursor_op,
        v_sort_column,
        v_sort_order,
        v_sort_order,
        v_sort_order
    );

    -- version is the third tiebreak component for two versions of the same
    -- key tying on both timestamp and name (see filtered CTE / ORDER BY above)
    RETURN QUERY EXECUTE v_query
    USING v_prefix, p_bucket_id, p_level, p_limit, p_start_after, p_sort_column_after, noncurrent_versions, delete_markers, coalesce(p_start_after_version, ''), v_prefix_pattern;
END;
$_$;


--
-- Name: search_v2(text, text, integer, integer, text, text, text, text, text, text, timestamp with time zone, text, boolean); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search_v2(prefix text, bucket_name text, limits integer DEFAULT 100, levels integer DEFAULT 1, start_after text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, sort_column text DEFAULT 'name'::text, sort_column_after text DEFAULT ''::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, start_after_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, start_after_version text DEFAULT ''::text, start_after_is_continuation boolean DEFAULT false) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $$
DECLARE
    v_sort_col text;
    v_sort_ord text;
    v_limit int;
BEGIN
    -- Cap limit to maximum of 1500 records
    v_limit := LEAST(coalesce(limits, 100), 1500);

    -- Validate and normalize sort_order
    v_sort_ord := lower(coalesce(sort_order, 'asc'));
    IF v_sort_ord NOT IN ('asc', 'desc') THEN
        v_sort_ord := 'asc';
    END IF;

    -- Validate and normalize sort_column
    v_sort_col := lower(coalesce(sort_column, 'name'));
    IF v_sort_col NOT IN ('name', 'updated_at', 'created_at') THEN
        v_sort_col := 'name';
    END IF;

    -- Route to appropriate implementation
    IF v_sort_col = 'name' THEN
        -- Use list_objects_with_delimiter for name sorting (most efficient: O(k * log n))
        RETURN QUERY
        SELECT
            split_part(l.name, '/', levels) AS key,
            l.name AS name,
            l.id,
            l.updated_at,
            l.created_at,
            l.last_accessed_at,
            l.metadata,
            l.version,
            l.archived_at,
            l.is_delete_marker,
            l.is_versioned
        FROM storage.list_objects_with_delimiter(
            bucket_name,
            coalesce(prefix, ''),
            '/',
            v_limit,
            CASE WHEN start_after_is_continuation THEN '' ELSE start_after END,
            CASE WHEN start_after_is_continuation THEN start_after ELSE '' END,
            v_sort_ord,
            noncurrent_versions,
            delete_markers,
            start_after_archived_at,
            start_after_version
        ) l;
    ELSE
        -- Use aggregation approach for timestamp sorting
        -- Not efficient for large datasets but supports correct pagination
        RETURN QUERY SELECT * FROM storage.search_by_timestamp(
            prefix, bucket_name, v_limit, levels, start_after,
            v_sort_ord, v_sort_col, sort_column_after,
            noncurrent_versions, delete_markers, start_after_version
        );
    END IF;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW; 
END;
$$;


--
-- Name: wake_lifecycle_state(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.wake_lifecycle_state() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.lifecycle_configuration IS NULL THEN
        RETURN NEW;
    END IF;

    PERFORM storage.reconcile_lifecycle_state(NEW.id, false);
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_log_entries; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.audit_log_entries (
    instance_id uuid,
    id uuid NOT NULL,
    payload json,
    created_at timestamp with time zone,
    ip_address character varying(64) DEFAULT ''::character varying NOT NULL
);


--
-- Name: TABLE audit_log_entries; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.audit_log_entries IS 'Auth: Audit trail for user actions.';


--
-- Name: custom_oauth_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.custom_oauth_providers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_type text NOT NULL,
    identifier text NOT NULL,
    name text NOT NULL,
    client_id text NOT NULL,
    client_secret text NOT NULL,
    acceptable_client_ids text[] DEFAULT '{}'::text[] NOT NULL,
    scopes text[] DEFAULT '{}'::text[] NOT NULL,
    pkce_enabled boolean DEFAULT true NOT NULL,
    attribute_mapping jsonb DEFAULT '{}'::jsonb NOT NULL,
    authorization_params jsonb DEFAULT '{}'::jsonb NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    email_optional boolean DEFAULT false NOT NULL,
    issuer text,
    discovery_url text,
    skip_nonce_check boolean DEFAULT false NOT NULL,
    cached_discovery jsonb,
    discovery_cached_at timestamp with time zone,
    authorization_url text,
    token_url text,
    userinfo_url text,
    jwks_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    custom_claims_allowlist text[] DEFAULT '{}'::text[] NOT NULL,
    client_auth_method text DEFAULT 'client_secret'::text NOT NULL,
    client_assertion_audience text,
    CONSTRAINT custom_oauth_providers_authorization_url_https CHECK (((authorization_url IS NULL) OR (authorization_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_authorization_url_length CHECK (((authorization_url IS NULL) OR (char_length(authorization_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_client_id_length CHECK (((char_length(client_id) >= 1) AND (char_length(client_id) <= 512))),
    CONSTRAINT custom_oauth_providers_discovery_url_length CHECK (((discovery_url IS NULL) OR (char_length(discovery_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_identifier_format CHECK ((identifier ~ '^[a-z0-9][a-z0-9:-]{0,48}[a-z0-9]$'::text)),
    CONSTRAINT custom_oauth_providers_issuer_length CHECK (((issuer IS NULL) OR ((char_length(issuer) >= 1) AND (char_length(issuer) <= 2048)))),
    CONSTRAINT custom_oauth_providers_jwks_uri_https CHECK (((jwks_uri IS NULL) OR (jwks_uri ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_jwks_uri_length CHECK (((jwks_uri IS NULL) OR (char_length(jwks_uri) <= 2048))),
    CONSTRAINT custom_oauth_providers_name_length CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT custom_oauth_providers_oauth2_requires_endpoints CHECK (((provider_type <> 'oauth2'::text) OR ((authorization_url IS NOT NULL) AND (token_url IS NOT NULL) AND (userinfo_url IS NOT NULL)))),
    CONSTRAINT custom_oauth_providers_oidc_discovery_url_https CHECK (((provider_type <> 'oidc'::text) OR (discovery_url IS NULL) OR (discovery_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_issuer_https CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NULL) OR (issuer ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_requires_issuer CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NOT NULL))),
    CONSTRAINT custom_oauth_providers_provider_type_check CHECK ((provider_type = ANY (ARRAY['oauth2'::text, 'oidc'::text]))),
    CONSTRAINT custom_oauth_providers_token_url_https CHECK (((token_url IS NULL) OR (token_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_token_url_length CHECK (((token_url IS NULL) OR (char_length(token_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_userinfo_url_https CHECK (((userinfo_url IS NULL) OR (userinfo_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_userinfo_url_length CHECK (((userinfo_url IS NULL) OR (char_length(userinfo_url) <= 2048)))
);


--
-- Name: flow_state; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.flow_state (
    id uuid NOT NULL,
    user_id uuid,
    auth_code text,
    code_challenge_method auth.code_challenge_method,
    code_challenge text,
    provider_type text NOT NULL,
    provider_access_token text,
    provider_refresh_token text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    authentication_method text NOT NULL,
    auth_code_issued_at timestamp with time zone,
    invite_token text,
    referrer text,
    oauth_client_state_id uuid,
    linking_target_id uuid,
    email_optional boolean DEFAULT false NOT NULL
);


--
-- Name: TABLE flow_state; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.flow_state IS 'Stores metadata for all OAuth/SSO login flows';


--
-- Name: identities; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.identities (
    provider_id text NOT NULL,
    user_id uuid NOT NULL,
    identity_data jsonb NOT NULL,
    provider text NOT NULL,
    last_sign_in_at timestamp with time zone,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    email text GENERATED ALWAYS AS (lower((identity_data ->> 'email'::text))) STORED,
    id uuid DEFAULT gen_random_uuid() NOT NULL
);


--
-- Name: TABLE identities; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.identities IS 'Auth: Stores identities associated to a user.';


--
-- Name: COLUMN identities.email; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.identities.email IS 'Auth: Email is a generated column that references the optional email property in the identity_data';


--
-- Name: instances; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.instances (
    id uuid NOT NULL,
    uuid uuid,
    raw_base_config text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone
);


--
-- Name: TABLE instances; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.instances IS 'Auth: Manages users across multiple sites.';


--
-- Name: mfa_amr_claims; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_amr_claims (
    session_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    authentication_method text NOT NULL,
    id uuid NOT NULL
);


--
-- Name: TABLE mfa_amr_claims; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_amr_claims IS 'auth: stores authenticator method reference claims for multi factor authentication';


--
-- Name: mfa_challenges; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_challenges (
    id uuid NOT NULL,
    factor_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    verified_at timestamp with time zone,
    ip_address inet NOT NULL,
    otp_code text,
    web_authn_session_data jsonb
);


--
-- Name: TABLE mfa_challenges; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_challenges IS 'auth: stores metadata about challenge requests made';


--
-- Name: mfa_factors; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_factors (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    friendly_name text,
    factor_type auth.factor_type NOT NULL,
    status auth.factor_status NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    secret text,
    phone text,
    last_challenged_at timestamp with time zone,
    web_authn_credential jsonb,
    web_authn_aaguid uuid,
    last_webauthn_challenge_data jsonb
);


--
-- Name: TABLE mfa_factors; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_factors IS 'auth: stores metadata about factors';


--
-- Name: COLUMN mfa_factors.last_webauthn_challenge_data; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.mfa_factors.last_webauthn_challenge_data IS 'Stores the latest WebAuthn challenge data including attestation/assertion for customer verification';


--
-- Name: mfa_recovery_code_sets; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_recovery_code_sets (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    mfa_factor_id uuid NOT NULL,
    failed_verification_count integer DEFAULT 0 NOT NULL,
    verification_locked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mfa_recovery_code_sets_failed_verification_count_check CHECK ((failed_verification_count >= 0))
);


--
-- Name: mfa_recovery_codes; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_recovery_codes (
    id uuid NOT NULL,
    mfa_recovery_code_set_id uuid NOT NULL,
    code_hash text NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: oauth_authorizations; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_authorizations (
    id uuid NOT NULL,
    authorization_id text NOT NULL,
    client_id uuid NOT NULL,
    user_id uuid,
    redirect_uri text NOT NULL,
    scope text NOT NULL,
    state text,
    resource text,
    code_challenge text,
    code_challenge_method auth.code_challenge_method,
    response_type auth.oauth_response_type DEFAULT 'code'::auth.oauth_response_type NOT NULL,
    status auth.oauth_authorization_status DEFAULT 'pending'::auth.oauth_authorization_status NOT NULL,
    authorization_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '00:03:00'::interval) NOT NULL,
    approved_at timestamp with time zone,
    nonce text,
    CONSTRAINT oauth_authorizations_authorization_code_length CHECK ((char_length(authorization_code) <= 255)),
    CONSTRAINT oauth_authorizations_code_challenge_length CHECK ((char_length(code_challenge) <= 128)),
    CONSTRAINT oauth_authorizations_expires_at_future CHECK ((expires_at > created_at)),
    CONSTRAINT oauth_authorizations_nonce_length CHECK ((char_length(nonce) <= 255)),
    CONSTRAINT oauth_authorizations_redirect_uri_length CHECK ((char_length(redirect_uri) <= 2048)),
    CONSTRAINT oauth_authorizations_resource_length CHECK ((char_length(resource) <= 2048)),
    CONSTRAINT oauth_authorizations_scope_length CHECK ((char_length(scope) <= 4096)),
    CONSTRAINT oauth_authorizations_state_length CHECK ((char_length(state) <= 4096))
);


--
-- Name: oauth_client_states; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_client_states (
    id uuid NOT NULL,
    provider_type text NOT NULL,
    code_verifier text,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: TABLE oauth_client_states; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.oauth_client_states IS 'Stores OAuth states for third-party provider authentication flows where Supabase acts as the OAuth client.';


--
-- Name: oauth_clients; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_clients (
    id uuid NOT NULL,
    client_secret_hash text,
    registration_type auth.oauth_registration_type NOT NULL,
    redirect_uris text NOT NULL,
    grant_types text NOT NULL,
    client_name text,
    client_uri text,
    logo_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    client_type auth.oauth_client_type DEFAULT 'confidential'::auth.oauth_client_type NOT NULL,
    token_endpoint_auth_method text NOT NULL,
    CONSTRAINT oauth_clients_client_name_length CHECK ((char_length(client_name) <= 1024)),
    CONSTRAINT oauth_clients_client_uri_length CHECK ((char_length(client_uri) <= 2048)),
    CONSTRAINT oauth_clients_logo_uri_length CHECK ((char_length(logo_uri) <= 2048)),
    CONSTRAINT oauth_clients_token_endpoint_auth_method_check CHECK ((token_endpoint_auth_method = ANY (ARRAY['client_secret_basic'::text, 'client_secret_post'::text, 'none'::text])))
);


--
-- Name: oauth_consents; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_consents (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    client_id uuid NOT NULL,
    scopes text NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone,
    CONSTRAINT oauth_consents_revoked_after_granted CHECK (((revoked_at IS NULL) OR (revoked_at >= granted_at))),
    CONSTRAINT oauth_consents_scopes_length CHECK ((char_length(scopes) <= 2048)),
    CONSTRAINT oauth_consents_scopes_not_empty CHECK ((char_length(TRIM(BOTH FROM scopes)) > 0))
);


--
-- Name: one_time_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.one_time_tokens (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    token_type auth.one_time_token_type NOT NULL,
    token_hash text NOT NULL,
    relates_to text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    link_token_hash text,
    CONSTRAINT one_time_tokens_token_hash_check CHECK ((char_length(token_hash) > 0))
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.refresh_tokens (
    instance_id uuid,
    id bigint NOT NULL,
    token character varying(255),
    user_id character varying(255),
    revoked boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    parent character varying(255),
    session_id uuid
);


--
-- Name: TABLE refresh_tokens; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.refresh_tokens IS 'Auth: Store of tokens used to refresh JWT tokens once they expire.';


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: auth; Owner: -
--

CREATE SEQUENCE auth.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: auth; Owner: -
--

ALTER SEQUENCE auth.refresh_tokens_id_seq OWNED BY auth.refresh_tokens.id;


--
-- Name: saml_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.saml_providers (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    entity_id text NOT NULL,
    metadata_xml text NOT NULL,
    metadata_url text,
    attribute_mapping jsonb,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    name_id_format text,
    dedicated_scope boolean,
    CONSTRAINT "entity_id not empty" CHECK ((char_length(entity_id) > 0)),
    CONSTRAINT "metadata_url not empty" CHECK (((metadata_url = NULL::text) OR (char_length(metadata_url) > 0))),
    CONSTRAINT "metadata_xml not empty" CHECK ((char_length(metadata_xml) > 0))
);


--
-- Name: TABLE saml_providers; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.saml_providers IS 'Auth: Manages SAML Identity Provider connections.';


--
-- Name: saml_relay_states; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.saml_relay_states (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    request_id text NOT NULL,
    for_email text,
    redirect_to text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    flow_state_id uuid,
    CONSTRAINT "request_id not empty" CHECK ((char_length(request_id) > 0))
);


--
-- Name: TABLE saml_relay_states; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.saml_relay_states IS 'Auth: Contains SAML Relay State information for each Service Provider initiated login.';


--
-- Name: schema_migrations; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.schema_migrations (
    version character varying(255) NOT NULL
);


--
-- Name: TABLE schema_migrations; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.schema_migrations IS 'Auth: Manages updates to the auth system.';


--
-- Name: scim_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.scim_tokens (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    token_hash text NOT NULL,
    prefix text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    last_used_at timestamp with time zone,
    CONSTRAINT scim_tokens_expires_at_future CHECK (((expires_at IS NULL) OR (expires_at > created_at))),
    CONSTRAINT scim_tokens_revoked_after_created CHECK (((revoked_at IS NULL) OR (revoked_at >= created_at))),
    CONSTRAINT scim_tokens_token_hash_check CHECK ((token_hash ~ '^[0-9a-f]{64}$'::text))
);


--
-- Name: scim_users; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.scim_users (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    user_id uuid,
    resource jsonb NOT NULL,
    user_name text GENERATED ALWAYS AS (lower((resource ->> 'userName'::text))) STORED NOT NULL,
    external_id text GENERATED ALWAYS AS ((resource ->> 'externalId'::text)) STORED,
    active boolean GENERATED ALWAYS AS (COALESCE(((resource ->> 'active'::text))::boolean, true)) STORED NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: sessions; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    factor_id uuid,
    aal auth.aal_level,
    not_after timestamp with time zone,
    refreshed_at timestamp without time zone,
    user_agent text,
    ip inet,
    tag text,
    oauth_client_id uuid,
    refresh_token_hmac_key text,
    refresh_token_counter bigint,
    scopes text,
    CONSTRAINT sessions_scopes_length CHECK ((char_length(scopes) <= 4096))
);


--
-- Name: TABLE sessions; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sessions IS 'Auth: Stores session data associated to a user.';


--
-- Name: COLUMN sessions.not_after; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.not_after IS 'Auth: Not after is a nullable column that contains a timestamp after which the session should be regarded as expired.';


--
-- Name: COLUMN sessions.refresh_token_hmac_key; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.refresh_token_hmac_key IS 'Holds a HMAC-SHA256 key used to sign refresh tokens for this session.';


--
-- Name: COLUMN sessions.refresh_token_counter; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.refresh_token_counter IS 'Holds the ID (counter) of the last issued refresh token.';


--
-- Name: sso_domains; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sso_domains (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    domain text NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    CONSTRAINT "domain not empty" CHECK ((char_length(domain) > 0))
);


--
-- Name: TABLE sso_domains; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sso_domains IS 'Auth: Manages SSO email address domain mapping to an SSO Identity Provider.';


--
-- Name: sso_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sso_providers (
    id uuid NOT NULL,
    resource_id text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    disabled boolean,
    CONSTRAINT "resource_id not empty" CHECK (((resource_id = NULL::text) OR (char_length(resource_id) > 0)))
);


--
-- Name: TABLE sso_providers; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sso_providers IS 'Auth: Manages SSO identity provider information; see saml_providers for SAML.';


--
-- Name: COLUMN sso_providers.resource_id; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sso_providers.resource_id IS 'Auth: Uniquely identifies a SSO provider according to a user-chosen resource ID (case insensitive), useful in infrastructure as code.';


--
-- Name: users; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.users (
    instance_id uuid,
    id uuid NOT NULL,
    aud character varying(255),
    role character varying(255),
    email character varying(255),
    encrypted_password character varying(255),
    email_confirmed_at timestamp with time zone,
    invited_at timestamp with time zone,
    confirmation_token character varying(255),
    confirmation_sent_at timestamp with time zone,
    recovery_token character varying(255),
    recovery_sent_at timestamp with time zone,
    email_change_token_new character varying(255),
    email_change character varying(255),
    email_change_sent_at timestamp with time zone,
    last_sign_in_at timestamp with time zone,
    raw_app_meta_data jsonb,
    raw_user_meta_data jsonb,
    is_super_admin boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    phone text DEFAULT NULL::character varying,
    phone_confirmed_at timestamp with time zone,
    phone_change text DEFAULT ''::character varying,
    phone_change_token character varying(255) DEFAULT ''::character varying,
    phone_change_sent_at timestamp with time zone,
    confirmed_at timestamp with time zone GENERATED ALWAYS AS (LEAST(email_confirmed_at, phone_confirmed_at)) STORED,
    email_change_token_current character varying(255) DEFAULT ''::character varying,
    email_change_confirm_status smallint DEFAULT 0,
    banned_until timestamp with time zone,
    reauthentication_token character varying(255) DEFAULT ''::character varying,
    reauthentication_sent_at timestamp with time zone,
    is_sso_user boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    is_anonymous boolean DEFAULT false NOT NULL,
    CONSTRAINT users_email_change_confirm_status_check CHECK (((email_change_confirm_status >= 0) AND (email_change_confirm_status <= 2)))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.users IS 'Auth: Stores user login data within a secure schema.';


--
-- Name: COLUMN users.is_sso_user; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.users.is_sso_user IS 'Auth: Set this column to true when the account comes from SSO. These accounts can have duplicate emails.';


--
-- Name: webauthn_challenges; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.webauthn_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    challenge_type text NOT NULL,
    session_data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    CONSTRAINT webauthn_challenges_challenge_type_check CHECK ((challenge_type = ANY (ARRAY['signup'::text, 'registration'::text, 'authentication'::text])))
);


--
-- Name: webauthn_credentials; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.webauthn_credentials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    credential_id bytea NOT NULL,
    public_key bytea NOT NULL,
    attestation_type text DEFAULT ''::text NOT NULL,
    aaguid uuid,
    sign_count bigint DEFAULT 0 NOT NULL,
    transports jsonb DEFAULT '[]'::jsonb NOT NULL,
    backup_eligible boolean DEFAULT false NOT NULL,
    backed_up boolean DEFAULT false NOT NULL,
    friendly_name text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_used_at timestamp with time zone
);


--
-- Name: admin_group_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_group_categories (
    group_id text NOT NULL,
    needgod_net boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: chat_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_logs (
    id text NOT NULL,
    group_id text NOT NULL,
    author_id text,
    person_name text NOT NULL,
    log_date date NOT NULL,
    evangelists text[] DEFAULT '{}'::text[] NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    heard_gospel_count integer DEFAULT 0 NOT NULL,
    professed_count integer DEFAULT 0 NOT NULL,
    notes text DEFAULT ''::text,
    photo_url text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    location text DEFAULT ''::text
);


--
-- Name: chat_reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_reactions (
    chat_id text NOT NULL,
    user_id text NOT NULL,
    emoji text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chat_reactions_emoji_check CHECK ((emoji = ANY (ARRAY['Heart'::text, 'Fire'::text, 'Prayer'::text, 'Wow'::text])))
);


--
-- Name: event_rsvps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_rsvps (
    id text NOT NULL,
    event_id text NOT NULL,
    user_id text NOT NULL,
    response text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT event_rsvps_response_check CHECK ((response = ANY (ARRAY['going'::text, 'maybe'::text, 'not_going'::text])))
);


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id text NOT NULL,
    group_id text NOT NULL,
    title text NOT NULL,
    event_datetime timestamp with time zone NOT NULL,
    status text DEFAULT 'Confirmed'::text NOT NULL,
    description text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    location json,
    event_timezone text DEFAULT 'UTC'::text NOT NULL
);


--
-- Name: groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups (
    id text NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    timezone text DEFAULT 'UTC'::text NOT NULL,
    country text DEFAULT ''::text NOT NULL
);


--
-- Name: resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.resources (
    id text NOT NULL,
    group_id text NOT NULL,
    title text NOT NULL,
    url text NOT NULL,
    description text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    is_default boolean DEFAULT false NOT NULL,
    default_key text
);


--
-- Name: team_photos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.team_photos (
    id text NOT NULL,
    group_id text NOT NULL,
    author_id text NOT NULL,
    author_name text NOT NULL,
    photo_url text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    photo_date date DEFAULT CURRENT_DATE,
    note text DEFAULT ''::text
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    auth_user_id text NOT NULL,
    full_name text NOT NULL,
    email text NOT NULL,
    role text DEFAULT 'member'::text NOT NULL,
    group_id text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT users_role_check CHECK ((role = ANY (ARRAY['member'::text, 'admin'::text, 'director'::text, 'super_admin'::text])))
);


--
-- Name: messages; Type: TABLE; Schema: realtime; Owner: -
--

CREATE TABLE realtime.messages (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone
)
PARTITION BY RANGE (inserted_at);


--
-- Name: schema_migrations; Type: TABLE; Schema: realtime; Owner: -
--

CREATE TABLE realtime.schema_migrations (
    version bigint NOT NULL,
    inserted_at timestamp(0) without time zone DEFAULT now()
);


--
-- Name: subscription; Type: TABLE; Schema: realtime; Owner: -
--

CREATE TABLE realtime.subscription (
    id bigint NOT NULL,
    subscription_id uuid NOT NULL,
    entity regclass NOT NULL,
    filters realtime.user_defined_filter[] DEFAULT '{}'::realtime.user_defined_filter[] NOT NULL,
    claims jsonb NOT NULL,
    claims_role regrole GENERATED ALWAYS AS (realtime.to_regrole((claims ->> 'role'::text))) STORED NOT NULL,
    created_at timestamp without time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    action_filter text DEFAULT '*'::text,
    selected_columns text[],
    CONSTRAINT subscription_action_filter_check CHECK ((action_filter = ANY (ARRAY['*'::text, 'INSERT'::text, 'UPDATE'::text, 'DELETE'::text])))
);


--
-- Name: subscription_id_seq; Type: SEQUENCE; Schema: realtime; Owner: -
--

ALTER TABLE realtime.subscription ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME realtime.subscription_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: bucket_lifecycle_states; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.bucket_lifecycle_states (
    bucket_id text NOT NULL,
    generation uuid,
    next_run_at timestamp with time zone,
    claim_id uuid,
    claim_until timestamp with time zone,
    continuation jsonb,
    last_started_at timestamp with time zone,
    last_completed_at timestamp with time zone,
    last_success_at timestamp with time zone,
    last_result jsonb,
    failure_count integer DEFAULT 0 NOT NULL,
    last_error jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT bucket_lifecycle_continuation_object_check CHECK (((continuation IS NULL) OR (jsonb_typeof(continuation) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_failure_count_check CHECK ((failure_count >= 0)),
    CONSTRAINT bucket_lifecycle_last_result_object_check CHECK (((last_result IS NULL) OR (jsonb_typeof(last_result) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_recovery_due_check CHECK (((next_run_at IS NOT NULL) OR (NOT jsonb_path_exists(COALESCE(continuation, '{}'::jsonb), '$."batch"."inFlight"'::jsonpath))))
);


--
-- Name: buckets; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets (
    id text NOT NULL,
    name text NOT NULL,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    public boolean DEFAULT false,
    avif_autodetection boolean DEFAULT false,
    file_size_limit bigint,
    allowed_mime_types text[],
    owner_id text,
    type storage.buckettype DEFAULT 'STANDARD'::storage.buckettype NOT NULL,
    versioning_status text DEFAULT 'DISABLED'::text NOT NULL,
    lifecycle_configuration jsonb,
    lifecycle_configuration_generation uuid,
    CONSTRAINT buckets_lifecycle_configuration_pair_check CHECK (((lifecycle_configuration IS NULL) = (lifecycle_configuration_generation IS NULL))),
    CONSTRAINT buckets_lifecycle_configuration_shape_check CHECK (((lifecycle_configuration IS NULL) OR ((jsonb_typeof(lifecycle_configuration) = 'object'::text) AND (lifecycle_configuration ? 'rules'::text) AND
CASE
    WHEN (jsonb_typeof((lifecycle_configuration -> 'rules'::text)) = 'array'::text) THEN ((jsonb_array_length((lifecycle_configuration -> 'rules'::text)) >= 1) AND (jsonb_array_length((lifecycle_configuration -> 'rules'::text)) <= 1000))
    ELSE false
END))),
    CONSTRAINT buckets_lifecycle_configuration_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR ((lifecycle_configuration IS NULL) AND (lifecycle_configuration_generation IS NULL)))),
    CONSTRAINT buckets_versioning_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR (versioning_status = 'DISABLED'::text))),
    CONSTRAINT buckets_versioning_status_check CHECK ((versioning_status = ANY (ARRAY['DISABLED'::text, 'ENABLED'::text, 'SUSPENDED'::text])))
);


--
-- Name: COLUMN buckets.owner; Type: COMMENT; Schema: storage; Owner: -
--

COMMENT ON COLUMN storage.buckets.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: buckets_analytics; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets_analytics (
    name text NOT NULL,
    type storage.buckettype DEFAULT 'ANALYTICS'::storage.buckettype NOT NULL,
    format text DEFAULT 'ICEBERG'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: buckets_vectors; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets_vectors (
    id text NOT NULL,
    type storage.buckettype DEFAULT 'VECTOR'::storage.buckettype NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lifecycle_abandoned_artifacts; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.lifecycle_abandoned_artifacts (
    bucket_id text NOT NULL,
    key text NOT NULL,
    name text NOT NULL,
    version text,
    attempted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: migrations; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.migrations (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    hash character varying(40) NOT NULL,
    executed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: objects; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.objects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bucket_id text,
    name text,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    last_accessed_at timestamp with time zone DEFAULT now(),
    metadata jsonb,
    path_tokens text[] GENERATED ALWAYS AS (string_to_array(name, '/'::text)) STORED,
    version text,
    owner_id text,
    user_metadata jsonb,
    archived_at timestamp with time zone,
    is_delete_marker boolean DEFAULT false NOT NULL,
    is_versioned boolean DEFAULT false NOT NULL
);


--
-- Name: COLUMN objects.owner; Type: COMMENT; Schema: storage; Owner: -
--

COMMENT ON COLUMN storage.objects.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: s3_multipart_uploads; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.s3_multipart_uploads (
    id text NOT NULL,
    in_progress_size bigint DEFAULT 0 NOT NULL,
    upload_signature text NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    version text NOT NULL,
    owner_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_metadata jsonb,
    metadata jsonb
);


--
-- Name: s3_multipart_uploads_parts; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.s3_multipart_uploads_parts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    upload_id text NOT NULL,
    size bigint DEFAULT 0 NOT NULL,
    part_number integer NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    etag text NOT NULL,
    owner_id text,
    version text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: vector_indexes; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.vector_indexes (
    id text DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL COLLATE pg_catalog."C",
    bucket_id text NOT NULL,
    data_type text NOT NULL,
    dimension integer NOT NULL,
    distance_metric text NOT NULL,
    metadata_configuration jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('auth.refresh_tokens_id_seq'::regclass);


--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.audit_log_entries (instance_id, id, payload, created_at, ip_address) FROM stdin;
\.


--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.custom_oauth_providers (id, provider_type, identifier, name, client_id, client_secret, acceptable_client_ids, scopes, pkce_enabled, attribute_mapping, authorization_params, enabled, email_optional, issuer, discovery_url, skip_nonce_check, cached_discovery, discovery_cached_at, authorization_url, token_url, userinfo_url, jwks_uri, created_at, updated_at, custom_claims_allowlist, client_auth_method, client_assertion_audience) FROM stdin;
\.


--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.flow_state (id, user_id, auth_code, code_challenge_method, code_challenge, provider_type, provider_access_token, provider_refresh_token, created_at, updated_at, authentication_method, auth_code_issued_at, invite_token, referrer, oauth_client_state_id, linking_target_id, email_optional) FROM stdin;
\.


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at, id) FROM stdin;
076d0450-9fed-4b09-9280-534348781e8f	076d0450-9fed-4b09-9280-534348781e8f	{"sub": "076d0450-9fed-4b09-9280-534348781e8f", "email": "brenanarntz7@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-01 01:21:22.21804+00	2026-09-01 01:21:22.218108+00	2026-09-01 01:21:22.218108+00	4858d84f-44e9-456c-ad48-8aa11190105a
e502b67a-7403-4c1a-add8-e775fa654876	e502b67a-7403-4c1a-add8-e775fa654876	{"sub": "e502b67a-7403-4c1a-add8-e775fa654876", "email": "happyharmony90@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-07 03:22:24.431882+00	2026-09-07 03:22:24.431973+00	2026-09-07 03:22:24.431973+00	6dd1e0fc-96ed-45ff-b43e-33bf53b421c1
31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	{"sub": "31dcafbd-78d2-40d8-8c4e-0dbf09a5f945", "email": "nickwisda@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-05 19:32:49.013934+00	2026-09-05 19:32:49.013996+00	2026-09-05 19:32:49.013996+00	824f5c06-a562-4217-9f28-27196c89d463
bbcff4ff-63be-4133-953c-15b9844f2b84	bbcff4ff-63be-4133-953c-15b9844f2b84	{"sub": "bbcff4ff-63be-4133-953c-15b9844f2b84", "email": "zrgreer22@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-06 02:58:10.545717+00	2026-09-06 02:58:10.545767+00	2026-09-06 02:58:10.545767+00	c79ea2cf-6c77-4d2c-9656-e0e8253e8460
f53a01aa-ef97-4713-811f-6526c8108e64	f53a01aa-ef97-4713-811f-6526c8108e64	{"sub": "f53a01aa-ef97-4713-811f-6526c8108e64", "email": "josephmarkdoherty1993@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-06 14:51:11.847093+00	2026-09-06 14:51:11.847171+00	2026-09-06 14:51:11.847171+00	23b73bdb-199e-45de-9562-540799deff24
1ebc6224-54ce-43a5-a64b-a371aa604aa8	1ebc6224-54ce-43a5-a64b-a371aa604aa8	{"sub": "1ebc6224-54ce-43a5-a64b-a371aa604aa8", "email": "scarbaugh2000@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-09-12 03:04:17.702213+00	2026-09-12 03:04:17.702275+00	2026-09-12 03:04:17.702275+00	5d368667-67f4-4b4b-b4fb-1edf15e500bf
65274006-bd5a-4ab2-a3e9-79e649a484a4	65274006-bd5a-4ab2-a3e9-79e649a484a4	{"sub": "65274006-bd5a-4ab2-a3e9-79e649a484a4", "email": "palcivar93@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-10-08 23:42:50.256938+00	2026-10-08 23:42:50.257055+00	2026-10-08 23:42:50.257055+00	7c26b377-53bf-4f91-88c0-2a5d99bed350
57980266-c960-4c62-b4ff-7f0f4980636e	57980266-c960-4c62-b4ff-7f0f4980636e	{"sub": "57980266-c960-4c62-b4ff-7f0f4980636e", "email": "rchphil@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-10-08 23:48:41.985612+00	2026-10-08 23:48:41.985674+00	2026-10-08 23:48:41.985674+00	4fb4d166-9d4c-4801-947c-a16302180e50
cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	{"sub": "cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca", "email": "edsondessaint@icloud.com", "email_verified": false, "phone_verified": false}	email	2026-10-17 01:42:47.113901+00	2026-10-17 01:42:47.113972+00	2026-10-17 01:42:47.113972+00	d51e17bf-822f-45ed-8e65-40ae3a5ce711
ce7a6a18-4876-4a99-b471-a9e350debf80	ce7a6a18-4876-4a99-b471-a9e350debf80	{"sub": "ce7a6a18-4876-4a99-b471-a9e350debf80", "email": "kevinclarkarizona@yahoo.com", "email_verified": false, "phone_verified": false}	email	2026-10-19 01:29:07.801977+00	2026-10-19 01:29:07.802049+00	2026-10-19 01:29:07.802049+00	73ea00ed-3153-4f84-9d6f-77aadf331096
0063b678-f74a-425d-91d8-371f120f2fd0	0063b678-f74a-425d-91d8-371f120f2fd0	{"sub": "0063b678-f74a-425d-91d8-371f120f2fd0", "email": "jamieadam16@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-10-21 04:50:34.594857+00	2026-10-21 04:50:34.594915+00	2026-10-21 04:50:34.594915+00	454d6bdb-469c-4c5a-b670-06e542796dcd
0cd6f25c-6691-4332-9095-7feb3ab290ed	0cd6f25c-6691-4332-9095-7feb3ab290ed	{"sub": "0cd6f25c-6691-4332-9095-7feb3ab290ed", "email": "breezem@live.com", "email_verified": false, "phone_verified": false}	email	2026-10-21 04:52:55.778611+00	2026-10-21 04:52:55.778762+00	2026-10-21 04:52:55.778762+00	7e9fd3c2-154f-45e6-afd4-fe6103c05717
efc67408-bc8d-4c06-8c4e-c81a55203ed2	efc67408-bc8d-4c06-8c4e-c81a55203ed2	{"sub": "efc67408-bc8d-4c06-8c4e-c81a55203ed2", "email": "brojerome@me.com", "email_verified": false, "phone_verified": false}	email	2026-10-21 23:38:11.616557+00	2026-10-21 23:38:11.616608+00	2026-10-21 23:38:11.616608+00	c8f71ee0-0ed7-4a35-83a2-d9e5c505ca8e
5be5d2fb-32b5-4cbc-9af3-704d7a441dba	5be5d2fb-32b5-4cbc-9af3-704d7a441dba	{"sub": "5be5d2fb-32b5-4cbc-9af3-704d7a441dba", "email": "stephanie@southbrucebaking.com", "email_verified": false, "phone_verified": false}	email	2026-10-22 22:43:06.059451+00	2026-10-22 22:43:06.059504+00	2026-10-22 22:43:06.059504+00	5955f49c-2e09-423d-9f51-e0c7cda0e7a1
3d88e92c-8d4a-492e-8a3b-47008b9ffe55	3d88e92c-8d4a-492e-8a3b-47008b9ffe55	{"sub": "3d88e92c-8d4a-492e-8a3b-47008b9ffe55", "email": "estangg04@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-10-25 01:43:23.333365+00	2026-10-25 01:43:23.333426+00	2026-10-25 01:43:23.333426+00	112a378c-b5b2-4041-9f74-5569f87e1d86
6ce40a69-f87b-49be-8ce5-2c9be555f45e	6ce40a69-f87b-49be-8ce5-2c9be555f45e	{"sub": "6ce40a69-f87b-49be-8ce5-2c9be555f45e", "email": "isaacwolfsite@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-10-26 01:18:14.686557+00	2026-10-26 01:18:14.686614+00	2026-10-26 01:18:14.686614+00	285abdd6-9d08-487e-93dd-2983072eb33a
e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	{"sub": "e6b82f53-8fce-4367-9ba9-e6dcd92c6a20", "email": "everbe3@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-11-12 06:00:13.761383+00	2026-11-12 06:00:13.76143+00	2026-11-12 06:00:13.76143+00	9054c24c-8e0b-43f7-bb2c-25fd978fa36d
5f4fd90c-8048-4c50-9794-f17cec2fccb8	5f4fd90c-8048-4c50-9794-f17cec2fccb8	{"sub": "5f4fd90c-8048-4c50-9794-f17cec2fccb8", "email": "raymondarntz@yahoo.com", "email_verified": false, "phone_verified": false}	email	2026-11-23 02:34:55.748699+00	2026-11-23 02:34:55.748764+00	2026-11-23 02:34:55.748764+00	4dbf74e6-4968-4f3c-8324-26f8f3348dc6
e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	{"sub": "e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8", "email": "paulf441@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-12-01 23:28:44.684777+00	2026-12-01 23:28:44.684844+00	2026-12-01 23:28:44.684844+00	7d92f769-857a-4c43-a0ab-8e9c75e2b77e
8a8d9608-7063-4900-aed8-86620b0e7862	8a8d9608-7063-4900-aed8-86620b0e7862	{"sub": "8a8d9608-7063-4900-aed8-86620b0e7862", "email": "bbeck6182@gmail.com", "email_verified": false, "phone_verified": false}	email	2026-12-06 01:58:21.729946+00	2026-12-06 01:58:21.730003+00	2026-12-06 01:58:21.730003+00	54e13d32-3c3c-4c77-b2dd-4d9b570ee163
\.


--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.instances (id, uuid, raw_base_config, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.mfa_amr_claims (session_id, created_at, updated_at, authentication_method, id) FROM stdin;
8c93236d-b082-45eb-b5d0-8d9748e2a007	2026-11-23 02:40:48.859828+00	2026-11-23 02:40:48.859828+00	password	b6ea857d-3a22-49fd-b205-6692978aa59a
31c742f4-7fa4-45ed-a5d1-971ca1eb6cfb	2026-10-21 04:50:34.628354+00	2026-10-21 04:50:34.628354+00	password	1ec38ae9-e409-47d5-8b9e-2ec014cc7657
0944d804-830b-4815-b5e2-d1d2aebfee42	2026-10-21 04:52:55.810554+00	2026-10-21 04:52:55.810554+00	password	bd79ac69-7010-4015-a700-ae420ae8e722
4d7932f5-61da-42a5-8d82-cc6d4c1a4520	2026-10-03 00:34:12.843001+00	2026-10-03 00:34:12.843001+00	password	cd2a8e9e-82ed-4614-9ae2-4d4cb1c06cfb
4b6aa802-915c-4496-a8b6-f1a82a85ed30	2026-10-03 08:41:44.303741+00	2026-10-03 08:41:44.303741+00	password	eae851b0-988b-4e14-9003-0407e0fbaf00
7b0b6677-0421-42be-924c-25180109ccfb	2026-10-21 23:38:11.653797+00	2026-10-21 23:38:11.653797+00	password	1b6d4262-ec81-4e69-bd26-0a2116845c22
48f4f368-34cd-40c6-8993-44f6ce75b262	2026-10-06 16:50:32.560025+00	2026-10-06 16:50:32.560025+00	password	c6b926db-3f60-4673-b5a2-0136f6f688b2
ccef2096-5d63-43f8-bbb0-f3dede19073e	2026-12-01 01:19:25.050755+00	2026-12-01 01:19:25.050755+00	password	d3bc8ff1-f19b-44b5-a01d-bec8dd0c6c90
ac2905a6-e1a1-4fae-81f3-70c99ceb8dd9	2026-10-22 22:44:44.96282+00	2026-10-22 22:44:44.96282+00	password	7f659f4e-7eba-4909-993d-51ca08b5dfae
5bea1d87-6b33-41a2-8a20-3f5f61f19961	2026-10-09 01:18:34.025749+00	2026-10-09 01:18:34.025749+00	otp	0be2d213-6c34-477e-90d0-e27d07a877f4
a77595a1-a393-4b91-b569-517aca804067	2026-10-09 01:19:43.26135+00	2026-10-09 01:19:43.26135+00	password	fae82e03-c22f-4a06-aa4e-2d4c4f29016e
27d2f44f-7884-4c85-b5e9-d09e23e029ce	2026-12-01 23:29:43.000562+00	2026-12-01 23:29:43.000562+00	password	cb1510a4-b6e7-4b51-80da-363fc9d0ed55
5814261c-9dcf-4a89-ba14-116a46faa36f	2026-10-26 01:19:01.91105+00	2026-10-26 01:19:01.91105+00	password	50da591d-48cd-423b-9926-22484417b675
df207b3f-7cae-4cd8-affd-b81737fb1a05	2026-10-26 01:20:02.925594+00	2026-10-26 01:20:02.925594+00	password	ef49e729-7a53-4944-9a15-09da46a0f76e
450eeeba-45ac-4efd-aa46-4c50f1dcb0d5	2026-10-26 01:21:18.973991+00	2026-10-26 01:21:18.973991+00	password	94e90cf2-1836-4f24-a48b-7ae1a60c17ab
51dc90f0-474c-4b96-b8ec-aaaee426a3f2	2026-09-07 03:22:36.723885+00	2026-09-07 03:22:36.723885+00	otp	afe096e9-3348-4018-bd3a-c3621dd4113e
7b990c81-dfa5-4e68-b133-c3a31e871e1a	2026-09-07 03:23:16.570033+00	2026-09-07 03:23:16.570033+00	password	7c480195-df0a-412e-8024-3f0472b1429b
6514252f-7ac4-40bb-ab92-93c6169dd5d3	2026-10-26 14:45:12.064706+00	2026-10-26 14:45:12.064706+00	password	112014d3-7564-4e8c-bf48-a9a51784750e
c997f129-c71a-42d4-9589-f3a3d44536d7	2026-12-05 16:42:49.038595+00	2026-12-05 16:42:49.038595+00	password	8d18afcb-0103-47ca-82f3-059eb57af89a
de9ade86-8cbb-4a3f-8b88-75ffb85cab68	2026-11-01 04:30:30.769463+00	2026-11-01 04:30:30.769463+00	password	1c9fc39d-e906-4c77-bbd6-2cbf88293eb4
d8c0c3da-6e7f-4d1d-aad9-6e7c63659917	2026-11-08 00:30:37.18422+00	2026-11-08 00:30:37.18422+00	password	c5ec5fa4-bebe-4b7f-bec5-340cf8baa62a
bbd150f6-7e93-4613-bde3-dfcb61464de8	2026-11-08 01:46:19.278719+00	2026-11-08 01:46:19.278719+00	password	7f48ad1f-462f-420b-a2f5-1b7ef52123ff
a15c38f5-a3f5-40f6-9a5b-86d5effc82b5	2026-12-06 17:49:28.377816+00	2026-12-06 17:49:28.377816+00	password	78c59af5-82b2-4ceb-a511-c117456b7ea9
7ed84217-c57a-405d-8b13-18ae5b51871f	2026-12-06 17:49:28.392107+00	2026-12-06 17:49:28.392107+00	password	96052827-d5c0-44ca-b153-489d3ff624b8
ce728714-deee-4e43-8a8f-3a44e92af84f	2026-12-06 17:49:57.910154+00	2026-12-06 17:49:57.910154+00	password	e8d9b3cc-93ae-4317-b9eb-f62f3ad75d01
4abf034a-3f15-4459-8ed1-10f2e7e23a4d	2026-12-06 17:49:57.919516+00	2026-12-06 17:49:57.919516+00	password	51d6447c-30f7-4430-a1bb-cd7f125eab5e
57ad9b18-f6b8-45d4-88cd-a247c974f3f0	2026-12-06 17:49:58.607845+00	2026-12-06 17:49:58.607845+00	password	9ece0af4-acb0-494a-81f4-45d5e19f6c99
b7f2e2b4-46f8-45d3-8403-01aa6ebb23a2	2026-09-06 02:58:21.963682+00	2026-09-06 02:58:21.963682+00	otp	3b2800aa-aaf1-4e22-a544-b3f16ce98c18
7a394183-d10b-41f3-8ab3-858ef3bf3237	2026-09-06 02:58:43.121392+00	2026-09-06 02:58:43.121392+00	password	eef5a891-ceee-4207-b32d-713d320221c6
7896d1ce-9d4d-48d6-ae83-683355cd17ec	2026-09-06 03:00:35.624814+00	2026-09-06 03:00:35.624814+00	password	cea54701-6eda-4577-8005-5d0d840ce9a3
69b1b9b9-1fad-4705-a362-2585e91a635d	2026-09-06 03:04:38.194843+00	2026-09-06 03:04:38.194843+00	password	8d60e8d2-6d1b-4f31-8de9-9704735fe6fd
e56f8123-00f1-43b4-a7d9-8ae9fc1cb126	2026-09-06 03:05:19.128563+00	2026-09-06 03:05:19.128563+00	password	02b65faa-0c34-444f-ab59-08b9c0b745dd
20c462ad-2812-42b8-9fdf-cf711ff7e09f	2026-09-12 03:05:15.676916+00	2026-09-12 03:05:15.676916+00	otp	a496159a-381c-47a7-a9a9-4ac9c91da578
dee3317e-afca-4b08-a859-a85c8c1c41cd	2026-09-06 03:05:49.677813+00	2026-09-06 03:05:49.677813+00	password	29360b8a-7ef0-4510-bcdb-5b5b77609ebb
e9532283-ba4e-44ff-b267-fecef083014c	2026-09-12 03:07:02.558706+00	2026-09-12 03:07:02.558706+00	password	aae7e79c-8300-406d-bae7-8f64bdc49560
f48c92dc-f2e3-4ebd-80cb-29bc1d6bc12c	2026-09-12 03:07:05.646406+00	2026-09-12 03:07:05.646406+00	password	1fc60cdd-44fb-47f5-98f5-559ee14fbe5d
7e9219c4-7382-4bdf-ba14-b8ff05469014	2026-09-12 03:12:09.169636+00	2026-09-12 03:12:09.169636+00	password	de25164d-6d46-4331-819c-246682d5449e
38917c41-27d0-42fa-be81-db94a24f5815	2026-09-12 03:13:44.821692+00	2026-09-12 03:13:44.821692+00	password	b6c8544f-227d-4717-bbe3-5b787c7eca50
e727dbc7-3663-4fa5-aba4-8d44291662b4	2026-10-10 01:09:43.97208+00	2026-10-10 01:09:43.97208+00	password	eabc1d2a-ce23-457d-b46a-083026bf3b18
be8d7706-de0b-49b0-974b-d90ef01c145e	2026-10-12 16:48:53.753639+00	2026-10-12 16:48:53.753639+00	password	bac2c370-8260-41d8-98f8-ded9006f444e
5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984	2026-10-12 16:50:09.696959+00	2026-10-12 16:50:09.696959+00	password	84211923-36c4-46ea-8f8b-eee8b5c1bf37
9f17a903-bf86-4875-bbae-a01aa867b87b	2026-12-07 03:28:01.879673+00	2026-12-07 03:28:01.879673+00	password	44c95f92-80ee-4ef7-b4ff-d10db3a86499
f053bed9-9cf7-4c3b-a549-ccab16c4bcd8	2026-12-07 03:28:01.905481+00	2026-12-07 03:28:01.905481+00	password	145f8d2e-b886-4cc4-b8d5-de7d484729e5
664ca767-e797-4f96-8213-54aa6ac64dfd	2026-09-20 05:15:44.365727+00	2026-09-20 05:15:44.365727+00	password	028fab64-73d4-4bb5-982e-0ed3ff0278c7
67723a4e-8dd2-4d05-b962-4434daff9cb0	2026-09-27 14:53:41.316824+00	2026-09-27 14:53:41.316824+00	otp	72b7b6b8-39e3-4fdd-a38c-4d59d27caa19
5d2750e4-e257-4101-9b4d-d8e2c628584d	2026-10-15 08:57:02.351621+00	2026-10-15 08:57:02.351621+00	password	16eabcb9-7d26-4e83-a552-163fda7f5c71
de84530e-99bc-4c95-bfc2-fd6ee83e5af6	2026-09-27 14:55:06.175252+00	2026-09-27 14:55:06.175252+00	password	bbe57b6d-f149-4c4a-bda6-1a85cf398931
d9522dd5-9a08-45f1-aa56-5c6a7bea278a	2026-09-27 14:55:07.082922+00	2026-09-27 14:55:07.082922+00	password	bad8dbf4-2a3d-4e8f-9e39-2e79e70d8071
91cbe8f0-78c3-4584-9335-3afa9b0993be	2026-09-27 14:56:43.759928+00	2026-09-27 14:56:43.759928+00	password	c732f4ac-b969-4ec8-baa9-696a0429c07d
a951e651-e95a-485d-bda8-d771d1b5bc4d	2026-09-27 14:56:43.791481+00	2026-09-27 14:56:43.791481+00	password	375cc536-8957-4375-ad5b-1c2d3e688a4e
8f4cd5a7-1136-4c66-9b84-3e86752afc17	2026-11-12 06:03:28.067135+00	2026-11-12 06:03:28.067135+00	password	b8c17c9f-061d-4314-9ab6-96d79f21ccdf
54c3a345-173f-45b8-b20d-6c469cb7bdec	2026-11-12 06:05:33.902142+00	2026-11-12 06:05:33.902142+00	password	f74a9de3-6460-4f7d-9bd3-65be792f4d5f
a7ce5cf1-f8a5-43e2-af19-3faa515f9fe0	2026-11-12 06:08:26.991244+00	2026-11-12 06:08:26.991244+00	password	6c634963-3bf8-42b8-b1d3-567b60a88f46
e4facb9c-86e2-445e-8182-86d54f1b0031	2026-11-12 08:53:42.936566+00	2026-11-12 08:53:42.936566+00	password	6cc95b47-e1f9-4015-9a21-8fd2f812e29d
3eb9c8c8-3890-4d5c-afdf-4688277b85b5	2026-10-17 01:44:42.736902+00	2026-10-17 01:44:42.736902+00	password	c5ced989-5104-4026-895d-f14d16709f1a
e770dec1-0629-4f17-8358-031863023fba	2026-10-17 01:47:44.021035+00	2026-10-17 01:47:44.021035+00	password	96694de6-ee57-4b40-89e4-96b7528dcf16
f88e737c-c08c-4530-b6de-26b371b03018	2026-11-15 19:52:24.024336+00	2026-11-15 19:52:24.024336+00	password	b818b063-8333-412e-9ad1-002cda4b4034
b332e405-7a0c-446c-8d10-f0e7f79532f1	2026-11-19 21:12:08.307214+00	2026-11-19 21:12:08.307214+00	password	6ae4a323-9b7d-4660-8e7d-40adb7987992
afd8b6f9-994d-47e9-80b8-f370be5f7383	2026-11-20 10:27:06.67489+00	2026-11-20 10:27:06.67489+00	password	18f9d361-ff5d-40a3-bb02-fb31b9b3a07f
6ce1c210-945d-4979-90b0-0a272adde2fc	2026-12-07 18:55:38.133772+00	2026-12-07 18:55:38.133772+00	password	580f281f-0b2a-4c12-b951-f10a5bd79fcf
a3e37f2c-b4fd-4a1e-8402-add3871d292e	2026-12-07 18:55:51.221194+00	2026-12-07 18:55:51.221194+00	password	93b0f93f-52da-4fb7-935f-d7cb9e82e0a8
fb3d38d9-8fd8-4881-bf5b-b837fb91a9be	2026-12-07 18:57:24.379701+00	2026-12-07 18:57:24.379701+00	password	8377a04b-330e-46a9-89c7-fca4493960e8
fbfd8ffa-f103-4d38-992b-5fb85588927a	2026-12-07 18:58:48.880086+00	2026-12-07 18:58:48.880086+00	password	b6f9921d-b33a-4a12-8b66-474da6f5e6ed
169cccb6-276f-46e0-98c2-5c93de11a463	2026-12-08 03:32:34.407361+00	2026-12-08 03:32:34.407361+00	password	52e24a72-d395-4091-95fc-8dc049cf5bf8
1a9356d9-8699-4674-8f1e-4aad426245c3	2026-12-09 03:55:41.13348+00	2026-12-09 03:55:41.13348+00	password	e371d016-f83d-46ed-8064-a8c72b35b61e
a05dcda9-2f63-446b-999d-ca86c2e043f2	2026-12-10 17:31:50.052928+00	2026-12-10 17:31:50.052928+00	password	dd1c7b51-ecf0-4cb9-ade5-71cd797f7c35
97fe1349-2a9f-496a-a813-4956ed4d2bdb	2026-12-11 03:53:01.290985+00	2026-12-11 03:53:01.290985+00	password	e9d589de-c1fc-4975-a339-025042a22721
18f69e40-183a-40bd-9d0c-e7d82bc50275	2026-12-11 04:08:06.920909+00	2026-12-11 04:08:06.920909+00	password	dc600e27-16d5-45f2-a89a-b3373df3a283
\.


--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.mfa_challenges (id, factor_id, created_at, verified_at, ip_address, otp_code, web_authn_session_data) FROM stdin;
\.


--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret, phone, last_challenged_at, web_authn_credential, web_authn_aaguid, last_webauthn_challenge_data) FROM stdin;
\.


--
-- Data for Name: mfa_recovery_code_sets; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.mfa_recovery_code_sets (id, user_id, mfa_factor_id, failed_verification_count, verification_locked_until, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: mfa_recovery_codes; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.mfa_recovery_codes (id, mfa_recovery_code_set_id, code_hash, consumed_at, created_at) FROM stdin;
\.


--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.oauth_authorizations (id, authorization_id, client_id, user_id, redirect_uri, scope, state, resource, code_challenge, code_challenge_method, response_type, status, authorization_code, created_at, expires_at, approved_at, nonce) FROM stdin;
\.


--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.oauth_client_states (id, provider_type, code_verifier, created_at) FROM stdin;
\.


--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.oauth_clients (id, client_secret_hash, registration_type, redirect_uris, grant_types, client_name, client_uri, logo_uri, created_at, updated_at, deleted_at, client_type, token_endpoint_auth_method) FROM stdin;
\.


--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.oauth_consents (id, user_id, client_id, scopes, granted_at, revoked_at) FROM stdin;
\.


--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.one_time_tokens (id, user_id, token_type, token_hash, relates_to, created_at, updated_at, expires_at, link_token_hash) FROM stdin;
a2b24df0-8494-40d7-9f20-3baaef3d7c8b	0063b678-f74a-425d-91d8-371f120f2fd0	recovery_token	c715feba910e7723af909ffabb075a8eb2e8a8dcf7e481e9f467fd95	jamieadam16@gmail.com	2026-10-21 04:50:35.986662	2026-10-21 04:50:35.986662	\N	\N
6861853b-a38d-4b12-a03c-55e30106d4c3	0cd6f25c-6691-4332-9095-7feb3ab290ed	recovery_token	78b8a151e0721feafbd5458eaeb44cbe79e892518b286bacee486377	breezem@live.com	2026-10-21 04:52:56.782272	2026-10-21 04:52:56.782272	\N	\N
edcdb769-8034-4cbe-b54e-b43d7d20d21d	efc67408-bc8d-4c06-8c4e-c81a55203ed2	recovery_token	f0266b069836e5c819603a0805fdbfec3bc7903c80d727a48537a47f	brojerome@me.com	2026-10-21 23:38:13.468148	2026-10-21 23:38:13.468148	\N	\N
be457cf4-23ff-43f6-aab3-e4f85254ae85	076d0450-9fed-4b09-9280-534348781e8f	recovery_token	b2865d6d1b799987b8f5251c6561480d780afde73804b110af49c37d	brenanarntz7@gmail.com	2026-11-12 06:17:27.499464	2026-11-12 06:17:27.499464	\N	\N
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.refresh_tokens (instance_id, id, token, user_id, revoked, created_at, updated_at, parent, session_id) FROM stdin;
00000000-0000-0000-0000-000000000000	488	olrftqxvqxk4	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	f	2026-10-17 01:47:44.01511+00	2026-10-17 01:47:44.01511+00	\N	e770dec1-0629-4f17-8358-031863023fba
00000000-0000-0000-0000-000000000000	335	ktx4pg52nxia	f53a01aa-ef97-4713-811f-6526c8108e64	f	2026-09-27 14:56:43.755901+00	2026-09-27 14:56:43.755901+00	\N	91cbe8f0-78c3-4584-9335-3afa9b0993be
00000000-0000-0000-0000-000000000000	385	2z7yedk4sjaw	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-08 21:53:13.913807+00	2026-10-10 01:08:35.321305+00	cqnepqkpbign	4b6aa802-915c-4496-a8b6-f1a82a85ed30
00000000-0000-0000-0000-000000000000	336	izne7lctobg7	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-27 14:56:43.789785+00	2026-09-27 16:03:07.554121+00	\N	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	353	lhlahopymqbw	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-30 02:18:15.395792+00	2026-10-02 06:26:45.259551+00	u5ekgzgt3yzp	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	608	mxs2ajg5phep	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-01 23:44:04.276198+00	2026-11-02 03:20:54.833262+00	pmcy6wggyuv6	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	360	cfqb55xxeojs	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-03 02:33:04.42999+00	2026-10-03 08:41:16.698444+00	ntxrxeojhsoz	4d7932f5-61da-42a5-8d82-cc6d4c1a4520
00000000-0000-0000-0000-000000000000	339	o6spr44fmj6x	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-27 19:03:30.366077+00	2026-09-28 02:07:15.562648+00	jqiq7ogx3g6l	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	356	jjdsezqm6pc4	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-02 06:26:45.277532+00	2026-10-10 15:48:21.715758+00	lhlahopymqbw	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	199	cdraxulhpf6k	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-07 03:23:16.56503+00	2026-09-09 21:01:13.128856+00	\N	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	141	og2i3u4bb4lb	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-06 06:43:27.586524+00	2026-09-07 00:21:58.391728+00	uomqy43wb4nt	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	425	4vljc7gp2a52	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-10 15:48:21.733498+00	2026-10-10 17:31:44.911077+00	jjdsezqm6pc4	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	364	x7uur2vg4aos	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-10-04 23:47:49.58812+00	2026-10-25 01:40:50.889376+00	hmlaac4fk365	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	431	lc5qnqbywsvq	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-11 03:43:03.371729+00	2026-10-11 11:34:43.091362+00	3cscjb7pb2td	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	123	wvr5ca6q6ll4	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-09-06 02:58:21.961488+00	2026-09-06 02:58:21.961488+00	\N	b7f2e2b4-46f8-45d3-8403-01aa6ebb23a2
00000000-0000-0000-0000-000000000000	124	dwfneyfq4pzz	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-09-06 02:58:43.1196+00	2026-09-06 02:58:43.1196+00	\N	7a394183-d10b-41f3-8ab3-858ef3bf3237
00000000-0000-0000-0000-000000000000	125	ryw72gtbkghw	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-09-06 03:00:35.619245+00	2026-09-06 03:00:35.619245+00	\N	7896d1ce-9d4d-48d6-ae83-683355cd17ec
00000000-0000-0000-0000-000000000000	126	5rqmexm7dwce	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-09-06 03:04:38.172569+00	2026-09-06 03:04:38.172569+00	\N	69b1b9b9-1fad-4705-a362-2585e91a635d
00000000-0000-0000-0000-000000000000	127	w7t3qvz6n77p	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-09-06 03:05:19.121878+00	2026-09-06 03:05:19.121878+00	\N	e56f8123-00f1-43b4-a7d9-8ae9fc1cb126
00000000-0000-0000-0000-000000000000	161	kfmaebosonua	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-07 00:21:58.408117+00	2026-09-07 02:16:13.356588+00	og2i3u4bb4lb	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	422	zivhlzk7i3sw	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-10 03:28:08.627143+00	2026-10-12 01:19:44.603745+00	ktindjsrroke	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	392	6fkdoshcpuat	65274006-bd5a-4ab2-a3e9-79e649a484a4	f	2026-10-09 01:18:34.009123+00	2026-10-09 01:18:34.009123+00	\N	5bea1d87-6b33-41a2-8a20-3f5f61f19961
00000000-0000-0000-0000-000000000000	827	xpdyoplfswb2	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-07 18:55:38.130653+00	2026-12-07 18:55:38.130653+00	\N	6ce1c210-945d-4979-90b0-0a272adde2fc
00000000-0000-0000-0000-000000000000	393	6vydwjor4hlh	65274006-bd5a-4ab2-a3e9-79e649a484a4	t	2026-10-09 01:19:43.259721+00	2026-10-12 16:48:46.630355+00	\N	a77595a1-a393-4b91-b569-517aca804067
00000000-0000-0000-0000-000000000000	828	z2hxxnkmyerx	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-07 18:55:51.217827+00	2026-12-07 18:55:51.217827+00	\N	a3e37f2c-b4fd-4a1e-8402-add3871d292e
00000000-0000-0000-0000-000000000000	213	4bxlzs7omwx7	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-09 21:01:13.147009+00	2026-09-10 00:10:22.978818+00	cdraxulhpf6k	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	832	tbhba7lr5pqh	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-07 21:41:31.621957+00	2026-12-07 23:18:07.577949+00	sqgdnxyr736o	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	837	iuvsj56pnpnh	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-08 08:53:06.329342+00	2026-12-08 23:25:59.423617+00	lsyp5q4ejjkn	169cccb6-276f-46e0-98c2-5c93de11a463
00000000-0000-0000-0000-000000000000	441	56qs2gqx2cmq	65274006-bd5a-4ab2-a3e9-79e649a484a4	t	2026-10-12 16:50:09.693336+00	2026-10-13 23:04:39.743242+00	\N	5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984
00000000-0000-0000-0000-000000000000	128	uomqy43wb4nt	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-06 03:05:49.67613+00	2026-09-06 06:43:27.564918+00	\N	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	841	wazxbgucz6jq	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-09 03:07:44.859924+00	2026-12-09 15:32:36.445275+00	5sw5asvw3p6q	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	453	mtd7fc4youml	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-13 05:20:27.770931+00	2026-10-15 08:56:47.66664+00	dbxmksp6dufl	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	801	hq4kpzrjfgic	8a8d9608-7063-4900-aed8-86620b0e7862	t	2026-12-07 03:28:01.900697+00	2026-12-09 22:41:05.084979+00	\N	f053bed9-9cf7-4c3b-a549-ccab16c4bcd8
00000000-0000-0000-0000-000000000000	845	htqahvpsbshe	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-09 19:08:38.825733+00	2026-12-10 00:28:31.452745+00	ytk4oqxle2pf	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	849	om2ruob5jiv6	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-10 17:31:48.766984+00	2026-12-10 17:31:48.766984+00	t4w2fqlvjk7n	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	850	aextbuwxet5f	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-10 17:31:50.039206+00	2026-12-11 04:08:04.509867+00	\N	a05dcda9-2f63-446b-999d-ca86c2e043f2
00000000-0000-0000-0000-000000000000	853	3kaq4tnt367t	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-11 04:08:04.517426+00	2026-12-11 04:08:04.517426+00	aextbuwxet5f	a05dcda9-2f63-446b-999d-ca86c2e043f2
00000000-0000-0000-0000-000000000000	854	ptvmb2euns45	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-11 04:08:06.917599+00	2026-12-11 04:08:06.917599+00	\N	18f69e40-183a-40bd-9d0c-e7d82bc50275
00000000-0000-0000-0000-000000000000	198	ens7vftfjvm2	e502b67a-7403-4c1a-add8-e775fa654876	f	2026-09-07 03:22:36.719891+00	2026-09-07 03:22:36.719891+00	\N	51dc90f0-474c-4b96-b8ec-aaaee426a3f2
00000000-0000-0000-0000-000000000000	171	g34as6dezxrq	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-07 02:16:13.377509+00	2026-09-07 04:56:24.848178+00	kfmaebosonua	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	200	brorhebsznz2	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-07 04:56:24.868065+00	2026-09-12 00:43:26.467982+00	g34as6dezxrq	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	238	u5k5kk7yeide	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-12 00:43:26.4866+00	2026-09-12 01:50:18.169615+00	brorhebsznz2	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	226	jeca652y5lsi	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-10 00:10:22.984948+00	2026-09-12 02:27:00.265042+00	4bxlzs7omwx7	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	239	sjhtxotsi4wh	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-12 01:50:18.183909+00	2026-09-12 03:02:53.676538+00	u5k5kk7yeide	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	244	l3jiahn32lzj	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-09-12 03:05:15.675169+00	2026-09-12 03:05:15.675169+00	\N	20c462ad-2812-42b8-9fdf-cf711ff7e09f
00000000-0000-0000-0000-000000000000	245	pauqidv6qoeg	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-09-12 03:07:02.553522+00	2026-09-12 03:07:02.553522+00	\N	e9532283-ba4e-44ff-b267-fecef083014c
00000000-0000-0000-0000-000000000000	246	dsjlgbef7le2	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-09-12 03:07:05.644789+00	2026-09-12 03:07:05.644789+00	\N	f48c92dc-f2e3-4ebd-80cb-29bc1d6bc12c
00000000-0000-0000-0000-000000000000	240	qtlghof7qnv7	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-12 02:27:00.277417+00	2026-09-12 04:18:39.65346+00	jeca652y5lsi	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	247	zqvexj7nhiry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-12 03:12:09.164632+00	2026-09-12 11:07:47.590453+00	\N	7e9219c4-7382-4bdf-ba14-b8ff05469014
00000000-0000-0000-0000-000000000000	419	tpw3ppotbpim	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-10-10 01:08:35.342592+00	2026-10-10 01:08:35.342592+00	2z7yedk4sjaw	4b6aa802-915c-4496-a8b6-f1a82a85ed30
00000000-0000-0000-0000-000000000000	337	jqiq7ogx3g6l	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-27 16:03:07.575192+00	2026-09-27 19:03:30.349682+00	izne7lctobg7	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	343	u5ekgzgt3yzp	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-28 02:07:15.58026+00	2026-09-30 02:18:15.376193+00	o6spr44fmj6x	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	357	6zzeqktyuei2	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-10-03 00:33:48.0513+00	2026-10-03 00:33:48.0513+00	gpcb63ojmnil	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	420	mdirkpwiyxwv	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-10 01:09:43.960394+00	2026-10-10 02:20:40.827825+00	\N	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	358	vpyqktczo7so	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-03 00:34:12.826461+00	2026-10-03 01:34:36.119436+00	\N	4d7932f5-61da-42a5-8d82-cc6d4c1a4520
00000000-0000-0000-0000-000000000000	361	sttk4gxawol6	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-10-03 08:41:16.714331+00	2026-10-03 08:41:16.714331+00	cfqb55xxeojs	4d7932f5-61da-42a5-8d82-cc6d4c1a4520
00000000-0000-0000-0000-000000000000	257	iak5maorjnr7	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-09-12 11:07:47.61056+00	2026-09-12 11:07:47.61056+00	zqvexj7nhiry	7e9219c4-7382-4bdf-ba14-b8ff05469014
00000000-0000-0000-0000-000000000000	677	asy3xa25bpgy	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-15 19:10:50.441659+00	2026-11-19 20:35:18.322756+00	li2rqgmsoyyj	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	745	q7lsgc2erone	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-01 01:19:25.049094+00	2026-12-01 03:31:50.338195+00	\N	ccef2096-5d63-43f8-bbb0-f3dede19073e
00000000-0000-0000-0000-000000000000	294	hmlaac4fk365	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-20 05:02:51.474119+00	2026-10-04 23:47:49.566652+00	m6hbbqw5qzm6	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	242	b67rrnn5ouei	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-12 03:02:53.68583+00	2026-09-12 23:07:44.486041+00	sjhtxotsi4wh	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	460	q2re4bq34tdg	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-15 04:40:14.553446+00	2026-10-18 17:17:24.837529+00	wslr3eggqbrw	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	685	kmfh6br7hxqk	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-19 20:35:18.343579+00	2026-11-21 02:58:19.476205+00	asy3xa25bpgy	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	774	xtxvhgciqmdf	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-05 16:36:24.033113+00	2026-12-06 00:49:59.183065+00	5hikfaicaw6g	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	249	6qu5km6citr2	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-12 03:13:44.818182+00	2026-09-12 16:08:20.563832+00	\N	38917c41-27d0-42fa-be81-db94a24f5815
00000000-0000-0000-0000-000000000000	432	gjicv3wgqe7e	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-11 11:34:43.114705+00	2026-10-11 15:02:14.669565+00	lc5qnqbywsvq	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	567	vksmgm2e2ost	6ce40a69-f87b-49be-8ce5-2c9be555f45e	f	2026-10-26 01:19:01.909452+00	2026-10-26 01:19:01.909452+00	\N	5814261c-9dcf-4a89-ba14-116a46faa36f
00000000-0000-0000-0000-000000000000	442	q2suckkvaxnc	65274006-bd5a-4ab2-a3e9-79e649a484a4	f	2026-10-12 17:56:00.805392+00	2026-10-12 17:56:00.805392+00	5o6elifpcu4h	be8d7706-de0b-49b0-974b-d90ef01c145e
00000000-0000-0000-0000-000000000000	784	33g6jljfiexd	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-06 02:16:25.774819+00	2026-12-06 03:49:57.84276+00	kl2wj6o54fnn	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	362	cqnepqkpbign	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-03 08:41:44.291476+00	2026-10-08 21:53:13.892737+00	\N	4b6aa802-915c-4496-a8b6-f1a82a85ed30
00000000-0000-0000-0000-000000000000	618	h6iytkhn5j5m	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-11-04 22:49:56.237515+00	2026-11-14 15:00:17.073328+00	govabm6bs7ei	48f4f368-34cd-40c6-8993-44f6ce75b262
00000000-0000-0000-0000-000000000000	268	x4u5unyczkbd	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-12 23:07:44.499305+00	2026-09-14 09:53:09.58952+00	b67rrnn5ouei	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	438	dbxmksp6dufl	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-12 01:19:44.616998+00	2026-10-13 05:20:27.759859+00	zivhlzk7i3sw	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	756	ayg6dkrw27so	e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	f	2026-12-01 23:29:42.998113+00	2026-12-01 23:29:42.998113+00	\N	27d2f44f-7884-4c85-b5e9-d09e23e029ce
00000000-0000-0000-0000-000000000000	496	dgmger4ntnoh	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-18 17:17:24.838192+00	2026-10-24 23:46:43.371816+00	q2re4bq34tdg	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	790	5pojdjwbgycn	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-06 17:49:28.375939+00	2026-12-06 17:49:28.375939+00	\N	a15c38f5-a3f5-40f6-9a5b-86d5effc82b5
00000000-0000-0000-0000-000000000000	791	dd2h5ixn6qsu	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-06 17:49:28.390439+00	2026-12-06 17:49:28.390439+00	\N	7ed84217-c57a-405d-8b13-18ae5b51871f
00000000-0000-0000-0000-000000000000	463	kksw7e2537ju	65274006-bd5a-4ab2-a3e9-79e649a484a4	t	2026-10-16 20:59:55.295092+00	2026-10-25 00:42:18.634555+00	lgkxvwydke3n	5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984
00000000-0000-0000-0000-000000000000	253	kelkftplrvlx	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-12 04:18:39.663769+00	2026-09-15 22:09:44.510151+00	qtlghof7qnv7	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	277	do5ghgydipuc	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-15 22:09:44.530416+00	2026-09-16 00:19:40.065887+00	kelkftplrvlx	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	435	wslr3eggqbrw	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-11 15:02:14.670541+00	2026-10-15 04:40:14.53436+00	gjicv3wgqe7e	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	568	vjl3ot4y66rp	6ce40a69-f87b-49be-8ce5-2c9be555f45e	t	2026-10-26 01:20:02.922441+00	2026-10-26 02:30:30.481459+00	\N	df207b3f-7cae-4cd8-affd-b81737fb1a05
00000000-0000-0000-0000-000000000000	575	azrkt6g2j4m3	6ce40a69-f87b-49be-8ce5-2c9be555f45e	f	2026-10-26 14:44:49.075117+00	2026-10-26 14:44:49.075117+00	jwgktezjjvqb	df207b3f-7cae-4cd8-affd-b81737fb1a05
00000000-0000-0000-0000-000000000000	576	42qwhqxjbd45	6ce40a69-f87b-49be-8ce5-2c9be555f45e	f	2026-10-26 14:45:12.048921+00	2026-10-26 14:45:12.048921+00	\N	6514252f-7ac4-40bb-ab92-93c6169dd5d3
00000000-0000-0000-0000-000000000000	559	kjgsy4bxmdwx	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-25 17:56:09.125212+00	2026-10-26 16:39:53.523202+00	fc26yhpoyesa	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	273	6r7hm472ga4r	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-14 09:53:09.610561+00	2026-09-17 08:28:28.860471+00	x4u5unyczkbd	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	758	xo4uqbsjvwxs	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-02 15:34:12.157015+00	2026-12-04 02:42:42.211287+00	7ag7dqrpl25x	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	284	ww5jdwdqnn3p	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-17 08:28:28.878809+00	2026-09-19 01:14:38.367208+00	6r7hm472ga4r	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	764	dz4fjquyav5q	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-04 02:42:42.222994+00	2026-12-04 03:46:15.253645+00	xo4uqbsjvwxs	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	287	5xj2x4mm7ruh	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-19 01:14:38.39265+00	2026-09-19 02:15:33.645039+00	ww5jdwdqnn3p	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	766	5kqvg5uxcvap	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-04 15:17:44.088761+00	2026-12-04 23:29:33.685926+00	cjanyr7tgvvv	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	751	fc4zde4ojohm	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-01 18:53:16.731692+00	2026-12-05 16:42:37.098592+00	kdcpmmxpokeb	ccef2096-5d63-43f8-bbb0-f3dede19073e
00000000-0000-0000-0000-000000000000	278	zkbwxravm5w7	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-16 00:19:40.08071+00	2026-09-20 02:42:11.094893+00	do5ghgydipuc	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	293	m6hbbqw5qzm6	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-09-20 02:42:11.121552+00	2026-09-20 05:02:51.460128+00	zkbwxravm5w7	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	263	3n6hjvwrzaeh	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-12 16:08:20.5768+00	2026-09-20 05:15:25.28125+00	6qu5km6citr2	38917c41-27d0-42fa-be81-db94a24f5815
00000000-0000-0000-0000-000000000000	295	vvemhtosuk7w	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-09-20 05:15:25.286818+00	2026-09-20 05:15:25.286818+00	3n6hjvwrzaeh	38917c41-27d0-42fa-be81-db94a24f5815
00000000-0000-0000-0000-000000000000	296	ofrlb3xj3awp	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-20 05:15:44.357189+00	2026-09-21 19:16:31.84068+00	\N	664ca767-e797-4f96-8213-54aa6ac64dfd
00000000-0000-0000-0000-000000000000	288	t4ykaalyuv2g	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-19 02:15:33.66024+00	2026-09-22 06:14:04.878812+00	5xj2x4mm7ruh	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	301	6r6dqyi3oiqu	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-21 19:16:31.865251+00	2026-09-21 20:43:40.53021+00	ofrlb3xj3awp	664ca767-e797-4f96-8213-54aa6ac64dfd
00000000-0000-0000-0000-000000000000	333	qhjkdqxrjcoo	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-09-27 14:55:07.081248+00	2026-10-01 13:39:03.027155+00	\N	d9522dd5-9a08-45f1-aa56-5c6a7bea278a
00000000-0000-0000-0000-000000000000	302	yh4s6y7dsxuv	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-21 20:43:40.549559+00	2026-09-22 00:17:18.418449+00	6r6dqyi3oiqu	664ca767-e797-4f96-8213-54aa6ac64dfd
00000000-0000-0000-0000-000000000000	421	ktindjsrroke	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-10 02:20:40.838866+00	2026-10-10 03:28:08.611331+00	mdirkpwiyxwv	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	487	dzwdyr6tkezp	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	t	2026-10-17 01:44:42.733337+00	2026-10-17 14:45:54.184064+00	\N	3eb9c8c8-3890-4d5c-afdf-4688277b85b5
00000000-0000-0000-0000-000000000000	355	jmx7klzxgr7y	f53a01aa-ef97-4713-811f-6526c8108e64	f	2026-10-01 13:39:03.048037+00	2026-10-01 13:39:03.048037+00	qhjkdqxrjcoo	d9522dd5-9a08-45f1-aa56-5c6a7bea278a
00000000-0000-0000-0000-000000000000	792	qyaj6hx6zr4q	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-06 17:49:57.905414+00	2026-12-06 17:49:57.905414+00	\N	ce728714-deee-4e43-8a8f-3a44e92af84f
00000000-0000-0000-0000-000000000000	490	nxu4fwvsexzl	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	f	2026-10-17 14:45:54.205055+00	2026-10-17 14:45:54.205055+00	dzwdyr6tkezp	3eb9c8c8-3890-4d5c-afdf-4688277b85b5
00000000-0000-0000-0000-000000000000	785	lrpj3s5hfzed	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-06 03:49:57.860958+00	2026-12-06 19:01:32.370736+00	33g6jljfiexd	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	306	gpcb63ojmnil	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-09-22 06:14:04.895472+00	2026-10-03 00:33:48.029852+00	t4ykaalyuv2g	dee3317e-afca-4b08-a859-a85c8c1c41cd
00000000-0000-0000-0000-000000000000	610	hcyculdncyio	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-02 03:20:54.855139+00	2026-11-02 21:53:38.806398+00	mxs2ajg5phep	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	359	ntxrxeojhsoz	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-03 01:34:36.138071+00	2026-10-03 02:33:04.415326+00	vpyqktczo7so	4d7932f5-61da-42a5-8d82-cc6d4c1a4520
00000000-0000-0000-0000-000000000000	678	i45grx5ejerq	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-15 19:52:23.995641+00	2026-11-17 02:38:53.63109+00	\N	f88e737c-c08c-4530-b6de-26b371b03018
00000000-0000-0000-0000-000000000000	427	5crvvxpfqe2s	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-10 17:31:44.932045+00	2026-10-10 22:22:36.05409+00	4vljc7gp2a52	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	682	zvbttejqhm6o	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-18 21:20:04.343565+00	2026-11-19 02:59:19.874983+00	tmwrepmpdfpw	f88e737c-c08c-4530-b6de-26b371b03018
00000000-0000-0000-0000-000000000000	305	sof3x4lqx7de	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-09-22 00:17:18.434463+00	2026-10-06 16:50:02.348226+00	yh4s6y7dsxuv	664ca767-e797-4f96-8213-54aa6ac64dfd
00000000-0000-0000-0000-000000000000	375	z2wooxtq6n3z	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-10-06 16:50:02.371317+00	2026-10-06 16:50:02.371317+00	sof3x4lqx7de	664ca767-e797-4f96-8213-54aa6ac64dfd
00000000-0000-0000-0000-000000000000	464	govabm6bs7ei	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-10-16 21:08:46.198707+00	2026-11-04 22:49:56.220448+00	vvxnlx475eyg	48f4f368-34cd-40c6-8993-44f6ce75b262
00000000-0000-0000-0000-000000000000	430	3cscjb7pb2td	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-10 22:22:36.07381+00	2026-10-11 03:43:03.355876+00	5crvvxpfqe2s	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	686	zyb76hkceoqt	ce7a6a18-4876-4a99-b471-a9e350debf80	f	2026-11-19 21:12:05.867617+00	2026-11-19 21:12:05.867617+00	t5tk7qwskhn6	f88e737c-c08c-4530-b6de-26b371b03018
00000000-0000-0000-0000-000000000000	829	agprfjotndv2	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-07 18:57:24.374323+00	2026-12-07 18:57:24.374323+00	\N	fb3d38d9-8fd8-4881-bf5b-b837fb91a9be
00000000-0000-0000-0000-000000000000	797	2monpwn34f6t	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-06 20:44:53.829605+00	2026-12-07 19:14:46.712251+00	c7nfddohsbxe	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	569	cfhdotn4epea	6ce40a69-f87b-49be-8ce5-2c9be555f45e	t	2026-10-26 01:21:18.970049+00	2026-10-26 14:42:56.681859+00	\N	450eeeba-45ac-4efd-aa46-4c50f1dcb0d5
00000000-0000-0000-0000-000000000000	573	jwgktezjjvqb	6ce40a69-f87b-49be-8ce5-2c9be555f45e	t	2026-10-26 02:30:30.494825+00	2026-10-26 14:44:49.067532+00	vjl3ot4y66rp	df207b3f-7cae-4cd8-affd-b81737fb1a05
00000000-0000-0000-0000-000000000000	439	pfhsyzsqzcxt	65274006-bd5a-4ab2-a3e9-79e649a484a4	f	2026-10-12 16:48:46.648193+00	2026-10-12 16:48:46.648193+00	6vydwjor4hlh	a77595a1-a393-4b91-b569-517aca804067
00000000-0000-0000-0000-000000000000	833	bmnyx7akcsq6	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-07 23:18:07.597899+00	2026-12-08 00:36:30.346058+00	tbhba7lr5pqh	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	842	y4koge2ourlo	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-09 03:55:41.101847+00	2026-12-09 03:55:41.101847+00	\N	1a9356d9-8699-4674-8f1e-4aad426245c3
00000000-0000-0000-0000-000000000000	687	cdcw7o5chhri	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-19 21:12:08.297056+00	2026-11-20 10:27:04.793215+00	\N	b332e405-7a0c-446c-8d10-f0e7f79532f1
00000000-0000-0000-0000-000000000000	440	5o6elifpcu4h	65274006-bd5a-4ab2-a3e9-79e649a484a4	t	2026-10-12 16:48:53.743839+00	2026-10-12 17:56:00.779685+00	\N	be8d7706-de0b-49b0-974b-d90ef01c145e
00000000-0000-0000-0000-000000000000	838	ytk4oqxle2pf	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-08 17:27:17.505494+00	2026-12-09 19:08:38.806581+00	x26ucfvcs3kf	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	462	t4k4z77kqzqn	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-10-15 08:57:02.338897+00	2026-11-08 00:30:14.150962+00	\N	5d2750e4-e257-4101-9b4d-d8e2c628584d
00000000-0000-0000-0000-000000000000	846	7u5utpmhbeiw	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-09 22:41:05.101503+00	2026-12-09 22:41:05.101503+00	hq4kpzrjfgic	f053bed9-9cf7-4c3b-a549-ccab16c4bcd8
00000000-0000-0000-0000-000000000000	621	zudd67fofnmi	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-11-08 00:30:14.15847+00	2026-11-08 00:30:14.15847+00	t4k4z77kqzqn	5d2750e4-e257-4101-9b4d-d8e2c628584d
00000000-0000-0000-0000-000000000000	851	4bozitrvt5fi	f53a01aa-ef97-4713-811f-6526c8108e64	f	2026-12-11 02:32:09.69994+00	2026-12-11 02:32:09.69994+00	xbyeb3qvt6jo	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	331	pilzpuh7rw7l	f53a01aa-ef97-4713-811f-6526c8108e64	f	2026-09-27 14:53:41.298897+00	2026-09-27 14:53:41.298897+00	\N	67723a4e-8dd2-4d05-b962-4434daff9cb0
00000000-0000-0000-0000-000000000000	332	6go2v5rgdbre	f53a01aa-ef97-4713-811f-6526c8108e64	f	2026-09-27 14:55:06.167305+00	2026-09-27 14:55:06.167305+00	\N	de84530e-99bc-4c95-bfc2-fd6ee83e5af6
00000000-0000-0000-0000-000000000000	461	y24lys6cwisv	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-10-15 08:56:47.689603+00	2026-10-15 08:56:47.689603+00	mtd7fc4youml	e727dbc7-3663-4fa5-aba4-8d44291662b4
00000000-0000-0000-0000-000000000000	455	lgkxvwydke3n	65274006-bd5a-4ab2-a3e9-79e649a484a4	t	2026-10-13 23:04:39.758221+00	2026-10-16 20:59:55.267888+00	56qs2gqx2cmq	5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984
00000000-0000-0000-0000-000000000000	376	vvxnlx475eyg	1ebc6224-54ce-43a5-a64b-a371aa604aa8	t	2026-10-06 16:50:32.552193+00	2026-10-16 21:08:46.19314+00	\N	48f4f368-34cd-40c6-8993-44f6ce75b262
00000000-0000-0000-0000-000000000000	607	pmcy6wggyuv6	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-01 18:02:15.597633+00	2026-11-01 23:44:04.260621+00	giub66ad2v44	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	514	whxbvzeqaxuv	0063b678-f74a-425d-91d8-371f120f2fd0	f	2026-10-21 04:50:34.624775+00	2026-10-21 04:50:34.624775+00	\N	31c742f4-7fa4-45ed-a5d1-971ca1eb6cfb
00000000-0000-0000-0000-000000000000	515	zco477k6h3l7	0cd6f25c-6691-4332-9095-7feb3ab290ed	f	2026-10-21 04:52:55.806482+00	2026-10-21 04:52:55.806482+00	\N	0944d804-830b-4815-b5e2-d1d2aebfee42
00000000-0000-0000-0000-000000000000	781	kl2wj6o54fnn	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-06 00:49:59.199416+00	2026-12-06 02:16:25.765342+00	xtxvhgciqmdf	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	545	fc26yhpoyesa	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-24 23:46:43.381735+00	2026-10-25 17:56:09.115137+00	dgmger4ntnoh	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	679	tmwrepmpdfpw	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-17 02:38:53.660212+00	2026-11-18 21:20:04.319223+00	i45grx5ejerq	f88e737c-c08c-4530-b6de-26b371b03018
00000000-0000-0000-0000-000000000000	611	bqh6qrtnblrk	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-02 21:53:38.823848+00	2026-11-04 21:11:22.013009+00	hcyculdncyio	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	521	oeivnvmxatb4	efc67408-bc8d-4c06-8c4e-c81a55203ed2	f	2026-10-21 23:38:11.6511+00	2026-10-21 23:38:11.6511+00	\N	7b0b6677-0421-42be-924c-25180109ccfb
00000000-0000-0000-0000-000000000000	574	37g6ystqvg3t	6ce40a69-f87b-49be-8ce5-2c9be555f45e	t	2026-10-26 14:42:56.707362+00	2026-12-02 16:54:54.974717+00	cfhdotn4epea	450eeeba-45ac-4efd-aa46-4c50f1dcb0d5
00000000-0000-0000-0000-000000000000	793	5nmtnrwdchqe	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-06 17:49:57.916837+00	2026-12-06 17:49:57.916837+00	\N	4abf034a-3f15-4459-8ed1-10f2e7e23a4d
00000000-0000-0000-0000-000000000000	622	v4oy2lcbh6fn	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-11-08 00:30:37.171498+00	2026-11-08 01:33:42.834452+00	\N	d8c0c3da-6e7f-4d1d-aad9-6e7c63659917
00000000-0000-0000-0000-000000000000	623	xxxvfeohv4m3	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-11-08 01:33:42.852997+00	2026-11-08 01:33:42.852997+00	v4oy2lcbh6fn	d8c0c3da-6e7f-4d1d-aad9-6e7c63659917
00000000-0000-0000-0000-000000000000	794	yx7r5i6zilyf	8a8d9608-7063-4900-aed8-86620b0e7862	t	2026-12-06 17:49:58.606299+00	2026-12-07 03:27:56.426685+00	\N	57ad9b18-f6b8-45d4-88cd-a247c974f3f0
00000000-0000-0000-0000-000000000000	624	xctrwtc75qde	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-11-08 01:46:19.270165+00	2026-11-08 02:44:32.624227+00	\N	bbd150f6-7e93-4613-bde3-dfcb61464de8
00000000-0000-0000-0000-000000000000	617	prdk2gw4cuhd	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-04 21:11:22.029362+00	2026-11-08 04:23:18.229341+00	bqh6qrtnblrk	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	578	2u4h5m6jjhnx	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-26 16:39:53.542891+00	2026-10-29 02:14:28.945746+00	kjgsy4bxmdwx	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	697	gi3oallqgx3j	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-21 20:21:28.894698+00	2026-11-22 03:41:23.341689+00	67xlxzdxsq3k	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	626	a6pks6trblnb	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-08 04:23:18.246647+00	2026-11-10 04:25:52.688147+00	prdk2gw4cuhd	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	701	3zhhc2dashc6	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-22 03:41:23.349006+00	2026-11-22 12:27:46.266411+00	gi3oallqgx3j	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	537	ozi3nnxr3qsu	5be5d2fb-32b5-4cbc-9af3-704d7a441dba	t	2026-10-22 22:44:44.959709+00	2026-10-23 03:03:45.536814+00	\N	ac2905a6-e1a1-4fae-81f3-70c99ceb8dd9
00000000-0000-0000-0000-000000000000	538	mq6hy7dnw67p	5be5d2fb-32b5-4cbc-9af3-704d7a441dba	f	2026-10-23 03:03:45.553343+00	2026-10-23 03:03:45.553343+00	ozi3nnxr3qsu	ac2905a6-e1a1-4fae-81f3-70c99ceb8dd9
00000000-0000-0000-0000-000000000000	830	sqgdnxyr736o	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-07 18:58:48.876578+00	2026-12-07 21:41:31.606641+00	\N	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	834	lrkiuthaahfo	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-08 00:36:30.362773+00	2026-12-09 01:14:13.542026+00	bmnyx7akcsq6	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	585	u7kuhz2q77hx	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-29 02:14:28.96539+00	2026-10-30 15:51:59.335866+00	2u4h5m6jjhnx	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	839	dnu76ldtzqbl	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-08 23:25:59.433785+00	2026-12-09 18:20:39.808251+00	iuvsj56pnpnh	169cccb6-276f-46e0-98c2-5c93de11a463
00000000-0000-0000-0000-000000000000	716	o3ejjgjdigp7	5f4fd90c-8048-4c50-9794-f17cec2fccb8	t	2026-11-23 02:40:48.858086+00	2026-11-24 00:48:01.948566+00	\N	8c93236d-b082-45eb-b5d0-8d9748e2a007
00000000-0000-0000-0000-000000000000	703	byk6u2dfolt5	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-22 12:27:46.282786+00	2026-11-24 19:24:56.972292+00	3zhhc2dashc6	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	718	o24rkvcu2fb6	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-24 19:24:56.998078+00	2026-11-25 01:59:28.195589+00	byk6u2dfolt5	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	843	ndsjsz67ja63	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-09 15:32:36.469793+00	2026-12-10 01:18:41.243708+00	wazxbgucz6jq	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	547	uf5kjeqaxsy4	65274006-bd5a-4ab2-a3e9-79e649a484a4	f	2026-10-25 00:42:18.643138+00	2026-10-25 00:42:18.643138+00	kksw7e2537ju	5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984
00000000-0000-0000-0000-000000000000	720	pwnhvpvacrdy	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-25 04:07:09.693593+00	2026-11-26 02:39:33.103499+00	3jsp6exma4ok	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	550	2lbvdqmu2otw	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-10-25 01:40:50.894154+00	2026-11-12 04:12:08.926067+00	x7uur2vg4aos	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	847	xbyeb3qvt6jo	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-10 00:28:31.470137+00	2026-12-11 02:32:09.682786+00	htqahvpsbshe	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	722	l5scunyljzel	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-26 12:22:09.161617+00	2026-11-26 16:03:48.541244+00	kk6hddhn4ka5	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	590	6yifsaapfog4	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-30 15:51:59.357577+00	2026-10-31 17:29:01.729223+00	u7kuhz2q77hx	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	625	xo7qd7otajan	bbcff4ff-63be-4133-953c-15b9844f2b84	t	2026-11-08 02:44:32.636654+00	2026-11-12 04:47:02.925948+00	xctrwtc75qde	bbd150f6-7e93-4613-bde3-dfcb61464de8
00000000-0000-0000-0000-000000000000	643	naztgp4enthm	bbcff4ff-63be-4133-953c-15b9844f2b84	f	2026-11-12 04:47:02.927144+00	2026-11-12 04:47:02.927144+00	xo7qd7otajan	bbd150f6-7e93-4613-bde3-dfcb61464de8
00000000-0000-0000-0000-000000000000	592	agswntf7zp5h	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-31 17:29:01.745206+00	2026-10-31 18:42:43.215616+00	6yifsaapfog4	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	728	4gjnch3x3wgb	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-26 19:50:24.516479+00	2026-11-27 04:27:52.017032+00	4mlwl4ufi7gr	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	730	s46cobds227z	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-27 04:27:52.037484+00	2026-11-27 23:44:00.389708+00	4gjnch3x3wgb	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	594	vqgmntii3wb7	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-31 18:42:43.229114+00	2026-10-31 22:42:15.869953+00	agswntf7zp5h	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	732	hma72gkbismc	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-28 19:49:03.628259+00	2026-11-29 19:59:31.327125+00	dagn3mnikp55	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	598	y45eesif5zo4	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-10-31 22:42:15.880683+00	2026-11-01 00:11:06.133174+00	vqgmntii3wb7	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	601	6tuiqmuzjjpl	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-01 00:11:06.145656+00	2026-11-01 02:24:21.265548+00	y45eesif5zo4	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	602	giub66ad2v44	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-01 02:24:21.283163+00	2026-11-01 18:02:15.578854+00	6tuiqmuzjjpl	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	655	ldvkjfsl7cyq	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	f	2026-11-12 06:03:28.063731+00	2026-11-12 06:03:28.063731+00	\N	8f4cd5a7-1136-4c66-9b84-3e86752afc17
00000000-0000-0000-0000-000000000000	656	jwjpu54qnrxm	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	f	2026-11-12 06:05:33.898726+00	2026-11-12 06:05:33.898726+00	\N	54c3a345-173f-45b8-b20d-6c469cb7bdec
00000000-0000-0000-0000-000000000000	657	oo7ghnaz4e22	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	f	2026-11-12 06:08:26.985285+00	2026-11-12 06:08:26.985285+00	\N	a7ce5cf1-f8a5-43e2-af19-3faa515f9fe0
00000000-0000-0000-0000-000000000000	630	vnps7wdxgc6z	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-10 04:25:52.702942+00	2026-11-12 10:52:10.18657+00	a6pks6trblnb	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	639	5lrx6mijpnrw	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-11-12 04:12:08.927857+00	2026-11-13 06:25:23.106009+00	2lbvdqmu2otw	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	604	w2ajmbf2zdpl	3d88e92c-8d4a-492e-8a3b-47008b9ffe55	t	2026-11-01 04:30:30.763136+00	2026-11-15 07:26:43.34202+00	\N	de9ade86-8cbb-4a3f-8b88-75ffb85cab68
00000000-0000-0000-0000-000000000000	661	li2rqgmsoyyj	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-12 10:52:10.209204+00	2026-11-15 19:10:50.423617+00	vnps7wdxgc6z	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	660	br76bk6ocyon	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	f	2026-11-12 08:53:42.901623+00	2026-11-12 08:53:42.901623+00	\N	e4facb9c-86e2-445e-8182-86d54f1b0031
00000000-0000-0000-0000-000000000000	750	kdcpmmxpokeb	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-01 03:31:50.358646+00	2026-12-01 18:53:16.704312+00	q7lsgc2erone	ccef2096-5d63-43f8-bbb0-f3dede19073e
00000000-0000-0000-0000-000000000000	666	3svrdvhpe6xs	e502b67a-7403-4c1a-add8-e775fa654876	t	2026-11-13 06:25:23.123444+00	2026-12-02 11:54:37.076846+00	5lrx6mijpnrw	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	757	omhyrnvgcs7z	e502b67a-7403-4c1a-add8-e775fa654876	f	2026-12-02 11:54:37.093259+00	2026-12-02 11:54:37.093259+00	3svrdvhpe6xs	7b990c81-dfa5-4e68-b133-c3a31e871e1a
00000000-0000-0000-0000-000000000000	742	7ag7dqrpl25x	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-01 01:08:16.752739+00	2026-12-02 15:34:12.134435+00	rlcueihqh7mk	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	684	t5tk7qwskhn6	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-19 02:59:19.896036+00	2026-11-19 21:12:05.848995+00	zvbttejqhm6o	f88e737c-c08c-4530-b6de-26b371b03018
00000000-0000-0000-0000-000000000000	689	tjnd2skiel74	ce7a6a18-4876-4a99-b471-a9e350debf80	f	2026-11-20 10:27:04.806112+00	2026-11-20 10:27:04.806112+00	cdcw7o5chhri	b332e405-7a0c-446c-8d10-f0e7f79532f1
00000000-0000-0000-0000-000000000000	759	qfc4bshrxgzo	6ce40a69-f87b-49be-8ce5-2c9be555f45e	f	2026-12-02 16:54:54.994725+00	2026-12-02 16:54:54.994725+00	37g6ystqvg3t	450eeeba-45ac-4efd-aa46-4c50f1dcb0d5
00000000-0000-0000-0000-000000000000	795	c7nfddohsbxe	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-06 19:01:32.397545+00	2026-12-06 20:44:53.820077+00	lrpj3s5hfzed	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	799	t23b5ofv6cxc	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-07 03:27:56.442962+00	2026-12-07 03:27:56.442962+00	yx7r5i6zilyf	57ad9b18-f6b8-45d4-88cd-a247c974f3f0
00000000-0000-0000-0000-000000000000	670	7ovj5laqomp5	1ebc6224-54ce-43a5-a64b-a371aa604aa8	f	2026-11-14 15:00:17.086762+00	2026-11-14 15:00:17.086762+00	h6iytkhn5j5m	48f4f368-34cd-40c6-8993-44f6ce75b262
00000000-0000-0000-0000-000000000000	800	kvvrppt4tf4h	8a8d9608-7063-4900-aed8-86620b0e7862	f	2026-12-07 03:28:01.867406+00	2026-12-07 03:28:01.867406+00	\N	9f17a903-bf86-4875-bbae-a01aa867b87b
00000000-0000-0000-0000-000000000000	765	cjanyr7tgvvv	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-04 03:46:15.268623+00	2026-12-04 15:17:44.064474+00	dz4fjquyav5q	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	693	67xlxzdxsq3k	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-21 02:58:19.487607+00	2026-11-21 20:21:28.87631+00	kmfh6br7hxqk	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	674	zxvcup4abjkj	3d88e92c-8d4a-492e-8a3b-47008b9ffe55	f	2026-11-15 07:26:43.366816+00	2026-11-15 07:26:43.366816+00	w2ajmbf2zdpl	de9ade86-8cbb-4a3f-8b88-75ffb85cab68
00000000-0000-0000-0000-000000000000	767	5hikfaicaw6g	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-04 23:29:33.701232+00	2026-12-05 16:36:24.025466+00	5kqvg5uxcvap	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	775	yny4psjuvkov	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	f	2026-12-05 16:42:37.106658+00	2026-12-05 16:42:37.106658+00	fc4zde4ojohm	ccef2096-5d63-43f8-bbb0-f3dede19073e
00000000-0000-0000-0000-000000000000	690	gy55lqu7dzzq	ce7a6a18-4876-4a99-b471-a9e350debf80	t	2026-11-20 10:27:06.668829+00	2026-11-22 07:47:50.91071+00	\N	afd8b6f9-994d-47e9-80b8-f370be5f7383
00000000-0000-0000-0000-000000000000	702	tefxm5q6unj7	ce7a6a18-4876-4a99-b471-a9e350debf80	f	2026-11-22 07:47:50.93477+00	2026-11-22 07:47:50.93477+00	gy55lqu7dzzq	afd8b6f9-994d-47e9-80b8-f370be5f7383
00000000-0000-0000-0000-000000000000	776	i7zuhteyeohk	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-05 16:42:49.033206+00	2026-12-08 03:32:34.325032+00	\N	c997f129-c71a-42d4-9589-f3a3d44536d7
00000000-0000-0000-0000-000000000000	835	2l3ksfbhjwwb	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	f	2026-12-08 03:32:34.34044+00	2026-12-08 03:32:34.34044+00	i7zuhteyeohk	c997f129-c71a-42d4-9589-f3a3d44536d7
00000000-0000-0000-0000-000000000000	836	lsyp5q4ejjkn	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	t	2026-12-08 03:32:34.397751+00	2026-12-08 08:53:06.307222+00	\N	169cccb6-276f-46e0-98c2-5c93de11a463
00000000-0000-0000-0000-000000000000	831	x26ucfvcs3kf	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-12-07 19:14:46.723422+00	2026-12-08 17:27:17.480599+00	2monpwn34f6t	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	840	5sw5asvw3p6q	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-09 01:14:13.563607+00	2026-12-09 03:07:44.841249+00	lrkiuthaahfo	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	717	fq62lhuhldhz	5f4fd90c-8048-4c50-9794-f17cec2fccb8	f	2026-11-24 00:48:01.971938+00	2026-11-24 00:48:01.971938+00	o3ejjgjdigp7	8c93236d-b082-45eb-b5d0-8d9748e2a007
00000000-0000-0000-0000-000000000000	844	molkptsb3qol	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	f	2026-12-09 18:20:39.825209+00	2026-12-09 18:20:39.825209+00	dnu76ldtzqbl	169cccb6-276f-46e0-98c2-5c93de11a463
00000000-0000-0000-0000-000000000000	719	3jsp6exma4ok	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-25 01:59:28.21277+00	2026-11-25 04:07:09.680928+00	o24rkvcu2fb6	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	721	kk6hddhn4ka5	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-26 02:39:33.126933+00	2026-11-26 12:22:09.143929+00	pwnhvpvacrdy	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	848	t4w2fqlvjk7n	076d0450-9fed-4b09-9280-534348781e8f	t	2026-12-10 01:18:41.252255+00	2026-12-10 17:31:48.745772+00	ndsjsz67ja63	fbfd8ffa-f103-4d38-992b-5fb85588927a
00000000-0000-0000-0000-000000000000	852	2olh2bdcvhd3	076d0450-9fed-4b09-9280-534348781e8f	f	2026-12-11 03:53:01.254152+00	2026-12-11 03:53:01.254152+00	\N	97fe1349-2a9f-496a-a813-4956ed4d2bdb
00000000-0000-0000-0000-000000000000	723	4mlwl4ufi7gr	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-26 16:03:48.570099+00	2026-11-26 19:50:24.494421+00	l5scunyljzel	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	731	dagn3mnikp55	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-27 23:44:00.408479+00	2026-11-28 19:49:03.606567+00	s46cobds227z	a951e651-e95a-485d-bda8-d771d1b5bc4d
00000000-0000-0000-0000-000000000000	734	rlcueihqh7mk	f53a01aa-ef97-4713-811f-6526c8108e64	t	2026-11-29 19:59:31.351622+00	2026-12-01 01:08:16.733433+00	hma72gkbismc	a951e651-e95a-485d-bda8-d771d1b5bc4d
\.


--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.saml_providers (id, sso_provider_id, entity_id, metadata_xml, metadata_url, attribute_mapping, created_at, updated_at, name_id_format, dedicated_scope) FROM stdin;
\.


--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.saml_relay_states (id, sso_provider_id, request_id, for_email, redirect_to, created_at, updated_at, flow_state_id) FROM stdin;
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.schema_migrations (version) FROM stdin;
20171026211738
20171026211808
20171026211834
20180103212743
20180108183307
20180119214651
20180125194653
00
20210710035447
20210722035447
20210730183235
20210909172000
20210927181326
20211122151130
20211124214934
20211202183645
20220114185221
20220114185340
20220224000811
20220323170000
20220429102000
20220531120530
20220614074223
20220811173540
20221003041349
20221003041400
20221011041400
20221020193600
20221021073300
20221021082433
20221027105023
20221114143122
20221114143410
20221125140132
20221208132122
20221215195500
20221215195800
20221215195900
20230116124310
20230116124412
20230131181311
20230322519590
20230402418590
20230411005111
20230508135423
20230523124323
20230818113222
20230914180801
20231027141322
20231114161723
20231117164230
20240115144230
20240214120130
20240306115329
20240314092811
20240427152123
20240612123726
20240729123726
20240802193726
20240806073726
20241009103726
20250717082212
20250731150234
20250804100000
20250901200500
20250903112500
20250904133000
20250925093508
20251007112900
20251104100000
20251111201300
20251201000000
20260115000000
20260121000000
20260219120000
20260302000000
20260625000000
20260821000000
20260821010000
20260824000000
20260824000001
20260831180000
20260911120000
20261030120000
20261116120000
\.


--
-- Data for Name: scim_tokens; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.scim_tokens (id, sso_provider_id, token_hash, prefix, created_at, expires_at, revoked_at, last_used_at) FROM stdin;
\.


--
-- Data for Name: scim_users; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.scim_users (id, sso_provider_id, user_id, resource, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.sessions (id, user_id, created_at, updated_at, factor_id, aal, not_after, refreshed_at, user_agent, ip, tag, oauth_client_id, refresh_token_hmac_key, refresh_token_counter, scopes) FROM stdin;
7e9219c4-7382-4bdf-ba14-b8ff05469014	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-12 03:12:09.160534+00	2026-09-12 11:07:47.643455+00	\N	aal1	\N	2026-09-12 11:07:47.643344	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	174.250.1.124	\N	\N	\N	\N	\N
a77595a1-a393-4b91-b569-517aca804067	65274006-bd5a-4ab2-a3e9-79e649a484a4	2026-10-09 01:19:43.256229+00	2026-10-12 16:48:46.684947+00	\N	aal1	\N	2026-10-12 16:48:46.684842	Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1	172.58.241.154	\N	\N	\N	\N	\N
4b6aa802-915c-4496-a8b6-f1a82a85ed30	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-10-03 08:41:44.269141+00	2026-10-10 01:08:35.378169+00	\N	aal1	\N	2026-10-10 01:08:35.378042	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	174.201.29.149	\N	\N	\N	\N	\N
de84530e-99bc-4c95-bfc2-fd6ee83e5af6	f53a01aa-ef97-4713-811f-6526c8108e64	2026-09-27 14:55:06.15487+00	2026-09-27 14:55:06.15487+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1 Ddg/26.5	99.36.241.193	\N	\N	\N	\N	\N
e727dbc7-3663-4fa5-aba4-8d44291662b4	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-10-10 01:09:43.942754+00	2026-10-15 08:56:47.725545+00	\N	aal1	\N	2026-10-15 08:56:47.725375	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	24.8.44.27	\N	\N	\N	\N	\N
20c462ad-2812-42b8-9fdf-cf711ff7e09f	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-12 03:05:15.670682+00	2026-09-12 03:05:15.670682+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/153.0.8010.24 Mobile/15E148 Safari/604.1	152.186.135.254	\N	\N	\N	\N	\N
e9532283-ba4e-44ff-b267-fecef083014c	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-12 03:07:02.551137+00	2026-09-12 03:07:02.551137+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/153.0.8010.24 Mobile/15E148 Safari/604.1	152.186.135.254	\N	\N	\N	\N	\N
f48c92dc-f2e3-4ebd-80cb-29bc1d6bc12c	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-12 03:07:05.643334+00	2026-09-12 03:07:05.643334+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/153.0.8010.24 Mobile/15E148 Safari/604.1	152.186.135.254	\N	\N	\N	\N	\N
5d2750e4-e257-4101-9b4d-d8e2c628584d	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-10-15 08:57:02.323956+00	2026-11-08 00:30:14.169474+00	\N	aal1	\N	2026-11-08 00:30:14.169356	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1	174.217.78.44	\N	\N	\N	\N	\N
7b990c81-dfa5-4e68-b133-c3a31e871e1a	e502b67a-7403-4c1a-add8-e775fa654876	2026-09-07 03:23:16.56144+00	2026-12-02 11:54:37.128388+00	\N	aal1	\N	2026-12-02 11:54:37.128268	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	115.186.234.33	\N	\N	\N	\N	\N
38917c41-27d0-42fa-be81-db94a24f5815	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-12 03:13:44.815806+00	2026-09-20 05:15:25.31127+00	\N	aal1	\N	2026-09-20 05:15:25.311146	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	152.186.135.254	\N	\N	\N	\N	\N
91cbe8f0-78c3-4584-9335-3afa9b0993be	f53a01aa-ef97-4713-811f-6526c8108e64	2026-09-27 14:56:43.75343+00	2026-09-27 14:56:43.75343+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5.2 Mobile/15E148 Safari/604.1	99.36.241.193	\N	\N	\N	\N	\N
d8c0c3da-6e7f-4d1d-aad9-6e7c63659917	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-11-08 00:30:37.155257+00	2026-11-08 01:33:42.889145+00	\N	aal1	\N	2026-11-08 01:33:42.889006	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1	174.217.78.44	\N	\N	\N	\N	\N
a951e651-e95a-485d-bda8-d771d1b5bc4d	f53a01aa-ef97-4713-811f-6526c8108e64	2026-09-27 14:56:43.788436+00	2026-12-11 02:32:09.73742+00	\N	aal1	\N	2026-12-11 02:32:09.737303	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.3 Mobile/15E148 Safari/604.1	68.49.83.33	\N	\N	\N	\N	\N
67723a4e-8dd2-4d05-b962-4434daff9cb0	f53a01aa-ef97-4713-811f-6526c8108e64	2026-09-27 14:53:41.283807+00	2026-09-27 14:53:41.283807+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1 Ddg/26.5	99.36.241.193	\N	\N	\N	\N	\N
48f4f368-34cd-40c6-8993-44f6ce75b262	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-10-06 16:50:32.534622+00	2026-11-14 15:00:17.112138+00	\N	aal1	\N	2026-11-14 15:00:17.112028	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	152.186.135.254	\N	\N	\N	\N	\N
fbfd8ffa-f103-4d38-992b-5fb85588927a	076d0450-9fed-4b09-9280-534348781e8f	2026-12-07 18:58:48.866618+00	2026-12-10 17:31:48.807658+00	\N	aal1	\N	2026-12-10 17:31:48.807518	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	174.211.36.74	\N	\N	\N	\N	\N
97fe1349-2a9f-496a-a813-4956ed4d2bdb	076d0450-9fed-4b09-9280-534348781e8f	2026-12-11 03:53:01.211777+00	2026-12-11 03:53:01.211777+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.150.0 Chrome/150.0.7871.250 Electron/43.8.13 Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
1a9356d9-8699-4674-8f1e-4aad426245c3	076d0450-9fed-4b09-9280-534348781e8f	2026-12-09 03:55:41.065061+00	2026-12-09 03:55:41.065061+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
5efc8f9f-7c1f-4e24-8ed0-b55b7b32f984	65274006-bd5a-4ab2-a3e9-79e649a484a4	2026-10-12 16:50:09.68559+00	2026-10-25 00:42:18.670594+00	\N	aal1	\N	2026-10-25 00:42:18.670429	Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1	100.36.231.202	\N	\N	\N	\N	\N
4d7932f5-61da-42a5-8d82-cc6d4c1a4520	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-10-03 00:34:12.796407+00	2026-10-03 08:41:16.748913+00	\N	aal1	\N	2026-10-03 08:41:16.748795	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	24.8.44.27	\N	\N	\N	\N	\N
d9522dd5-9a08-45f1-aa56-5c6a7bea278a	f53a01aa-ef97-4713-811f-6526c8108e64	2026-09-27 14:55:07.078739+00	2026-10-01 13:39:03.08451+00	\N	aal1	\N	2026-10-01 13:39:03.084397	Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1 Ddg/26.5	68.49.83.33	\N	\N	\N	\N	\N
dee3317e-afca-4b08-a859-a85c8c1c41cd	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 03:05:49.674125+00	2026-10-03 00:33:48.088755+00	\N	aal1	\N	2026-10-03 00:33:48.088581	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	174.201.13.113	\N	\N	\N	\N	\N
51dc90f0-474c-4b96-b8ec-aaaee426a3f2	e502b67a-7403-4c1a-add8-e775fa654876	2026-09-07 03:22:36.712636+00	2026-09-07 03:22:36.712636+00	\N	aal1	\N	\N	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Mobile Safari/537.36	138.207.234.56	\N	\N	\N	\N	\N
b7f2e2b4-46f8-45d3-8403-01aa6ebb23a2	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 02:58:21.95961+00	2026-09-06 02:58:21.95961+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36	24.8.44.27	\N	\N	\N	\N	\N
7a394183-d10b-41f3-8ab3-858ef3bf3237	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 02:58:43.118235+00	2026-09-06 02:58:43.118235+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36	24.8.44.27	\N	\N	\N	\N	\N
7896d1ce-9d4d-48d6-ae83-683355cd17ec	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 03:00:35.614787+00	2026-09-06 03:00:35.614787+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36	24.8.44.27	\N	\N	\N	\N	\N
69b1b9b9-1fad-4705-a362-2585e91a635d	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 03:04:38.141816+00	2026-09-06 03:04:38.141816+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	24.8.44.27	\N	\N	\N	\N	\N
e56f8123-00f1-43b4-a7d9-8ae9fc1cb126	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-09-06 03:05:19.108347+00	2026-09-06 03:05:19.108347+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	24.8.44.27	\N	\N	\N	\N	\N
664ca767-e797-4f96-8213-54aa6ac64dfd	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2026-09-20 05:15:44.34211+00	2026-10-06 16:50:02.406987+00	\N	aal1	\N	2026-10-06 16:50:02.406848	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	174.219.233.105	\N	\N	\N	\N	\N
5bea1d87-6b33-41a2-8a20-3f5f61f19961	65274006-bd5a-4ab2-a3e9-79e649a484a4	2026-10-09 01:18:33.985914+00	2026-10-09 01:18:33.985914+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1	96.255.215.151	\N	\N	\N	\N	\N
8f4cd5a7-1136-4c66-9b84-3e86752afc17	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	2026-11-12 06:03:28.05603+00	2026-11-12 06:03:28.05603+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.2 Mobile/15E148 Safari/604.1	72.81.131.154	\N	\N	\N	\N	\N
54c3a345-173f-45b8-b20d-6c469cb7bdec	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	2026-11-12 06:05:33.896566+00	2026-11-12 06:05:33.896566+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.2 Mobile/15E148 Safari/604.1	72.81.131.154	\N	\N	\N	\N	\N
e770dec1-0629-4f17-8358-031863023fba	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	2026-10-17 01:47:44.001765+00	2026-10-17 01:47:44.001765+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5.2 Mobile/15E148 Safari/604.1	73.46.122.43	\N	\N	\N	\N	\N
6ce1c210-945d-4979-90b0-0a272adde2fc	076d0450-9fed-4b09-9280-534348781e8f	2026-12-07 18:55:38.119133+00	2026-12-07 18:55:38.119133+00	\N	aal1	\N	\N	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
a3e37f2c-b4fd-4a1e-8402-add3871d292e	076d0450-9fed-4b09-9280-534348781e8f	2026-12-07 18:55:51.216695+00	2026-12-07 18:55:51.216695+00	\N	aal1	\N	\N	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
be8d7706-de0b-49b0-974b-d90ef01c145e	65274006-bd5a-4ab2-a3e9-79e649a484a4	2026-10-12 16:48:53.729959+00	2026-10-12 17:56:00.83648+00	\N	aal1	\N	2026-10-12 17:56:00.836378	Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1	76.209.212.65	\N	\N	\N	\N	\N
3eb9c8c8-3890-4d5c-afdf-4688277b85b5	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	2026-10-17 01:44:42.729377+00	2026-10-17 14:45:54.239511+00	\N	aal1	\N	2026-10-17 14:45:54.239403	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5.2 Mobile/15E148 Safari/604.1	174.61.101.100	\N	\N	\N	\N	\N
ac2905a6-e1a1-4fae-81f3-70c99ceb8dd9	5be5d2fb-32b5-4cbc-9af3-704d7a441dba	2026-10-22 22:44:44.946655+00	2026-10-23 03:03:45.582893+00	\N	aal1	\N	2026-10-23 03:03:45.582776	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	23.239.60.83	\N	\N	\N	\N	\N
7b0b6677-0421-42be-924c-25180109ccfb	efc67408-bc8d-4c06-8c4e-c81a55203ed2	2026-10-21 23:38:11.639507+00	2026-10-21 23:38:11.639507+00	\N	aal1	\N	\N	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36	174.236.32.215	\N	\N	\N	\N	\N
c997f129-c71a-42d4-9589-f3a3d44536d7	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	2026-12-05 16:42:49.025049+00	2026-12-08 03:32:34.371361+00	\N	aal1	\N	2026-12-08 03:32:34.371135	Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1	23.155.177.253	\N	\N	\N	\N	\N
a7ce5cf1-f8a5-43e2-af19-3faa515f9fe0	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	2026-11-12 06:08:26.969796+00	2026-11-12 06:08:26.969796+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.2 Mobile/15E148 Safari/604.1	72.81.131.154	\N	\N	\N	\N	\N
bbd150f6-7e93-4613-bde3-dfcb61464de8	bbcff4ff-63be-4133-953c-15b9844f2b84	2026-11-08 01:46:19.24646+00	2026-11-12 04:47:02.930853+00	\N	aal1	\N	2026-11-12 04:47:02.93072	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1	24.8.44.27	\N	\N	\N	\N	\N
f053bed9-9cf7-4c3b-a549-ccab16c4bcd8	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-07 03:28:01.89849+00	2026-12-09 22:41:05.131963+00	\N	aal1	\N	2026-12-09 22:41:05.13184	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	174.224.49.71	\N	\N	\N	\N	\N
e4facb9c-86e2-445e-8182-86d54f1b0031	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	2026-11-12 08:53:42.861016+00	2026-11-12 08:53:42.861016+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.2 Mobile/15E148 Safari/604.1	174.192.193.63	\N	\N	\N	\N	\N
de9ade86-8cbb-4a3f-8b88-75ffb85cab68	3d88e92c-8d4a-492e-8a3b-47008b9ffe55	2026-11-01 04:30:30.752241+00	2026-11-15 07:26:43.402275+00	\N	aal1	\N	2026-11-15 07:26:43.402128	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1	207.6.80.200	\N	\N	\N	\N	\N
afd8b6f9-994d-47e9-80b8-f370be5f7383	ce7a6a18-4876-4a99-b471-a9e350debf80	2026-11-20 10:27:06.657854+00	2026-11-22 07:47:50.970831+00	\N	aal1	\N	2026-11-22 07:47:50.970709	Mozilla/5.0 (Android 16; Mobile; rv:163.0) Gecko/163.0 Firefox/163.0	1.132.18.144	\N	\N	\N	\N	\N
5814261c-9dcf-4a89-ba14-116a46faa36f	6ce40a69-f87b-49be-8ce5-2c9be555f45e	2026-10-26 01:19:01.907947+00	2026-10-26 01:19:01.907947+00	\N	aal1	\N	\N	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36	138.88.112.141	\N	\N	\N	\N	\N
31c742f4-7fa4-45ed-a5d1-971ca1eb6cfb	0063b678-f74a-425d-91d8-371f120f2fd0	2026-10-21 04:50:34.612479+00	2026-10-21 04:50:34.612479+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
0944d804-830b-4815-b5e2-d1d2aebfee42	0cd6f25c-6691-4332-9095-7feb3ab290ed	2026-10-21 04:52:55.803194+00	2026-10-21 04:52:55.803194+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
f88e737c-c08c-4530-b6de-26b371b03018	ce7a6a18-4876-4a99-b471-a9e350debf80	2026-11-15 19:52:23.954167+00	2026-11-19 21:12:05.901668+00	\N	aal1	\N	2026-11-19 21:12:05.901553	Mozilla/5.0 (Android 16; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0	115.186.217.253	\N	\N	\N	\N	\N
b332e405-7a0c-446c-8d10-f0e7f79532f1	ce7a6a18-4876-4a99-b471-a9e350debf80	2026-11-19 21:12:08.281375+00	2026-11-20 10:27:04.843598+00	\N	aal1	\N	2026-11-20 10:27:04.843481	Mozilla/5.0 (Android 16; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0	144.130.154.193	\N	\N	\N	\N	\N
8c93236d-b082-45eb-b5d0-8d9748e2a007	5f4fd90c-8048-4c50-9794-f17cec2fccb8	2026-11-23 02:40:48.849992+00	2026-11-27 03:00:56.750415+00	\N	aal1	\N	2026-11-27 03:00:56.750301	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	172.58.121.200	\N	\N	\N	\N	\N
df207b3f-7cae-4cd8-affd-b81737fb1a05	6ce40a69-f87b-49be-8ce5-2c9be555f45e	2026-10-26 01:20:02.917372+00	2026-10-26 14:44:49.10445+00	\N	aal1	\N	2026-10-26 14:44:49.104269	Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/155.0.8059.37 Mobile/15E148 Safari/604.1	138.88.112.141	\N	\N	\N	\N	\N
6514252f-7ac4-40bb-ab92-93c6169dd5d3	6ce40a69-f87b-49be-8ce5-2c9be555f45e	2026-10-26 14:45:12.023171+00	2026-10-26 14:45:12.023171+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 26_6_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/155.0.8059.37 Mobile/15E148 Safari/604.1	138.88.112.141	\N	\N	\N	\N	\N
27d2f44f-7884-4c85-b5e9-d09e23e029ce	e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	2026-12-01 23:29:42.996975+00	2026-12-01 23:29:42.996975+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	115.186.217.253	\N	\N	\N	\N	\N
ce728714-deee-4e43-8a8f-3a44e92af84f	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-06 17:49:57.903058+00	2026-12-06 17:49:57.903058+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	174.224.54.173	\N	\N	\N	\N	\N
ccef2096-5d63-43f8-bbb0-f3dede19073e	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	2026-12-01 01:19:25.043976+00	2026-12-05 16:42:37.122765+00	\N	aal1	\N	2026-12-05 16:42:37.122626	Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1	23.155.177.253	\N	\N	\N	\N	\N
450eeeba-45ac-4efd-aa46-4c50f1dcb0d5	6ce40a69-f87b-49be-8ce5-2c9be555f45e	2026-10-26 01:21:18.967427+00	2026-12-02 16:54:55.025075+00	\N	aal1	\N	2026-12-02 16:54:55.02497	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	99.186.245.16	\N	\N	\N	\N	\N
4abf034a-3f15-4459-8ed1-10f2e7e23a4d	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-06 17:49:57.915654+00	2026-12-06 17:49:57.915654+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	174.224.54.173	\N	\N	\N	\N	\N
a15c38f5-a3f5-40f6-9a5b-86d5effc82b5	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-06 17:49:28.373064+00	2026-12-06 17:49:28.373064+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	174.224.54.173	\N	\N	\N	\N	\N
7ed84217-c57a-405d-8b13-18ae5b51871f	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-06 17:49:28.388623+00	2026-12-06 17:49:28.388623+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	174.224.54.173	\N	\N	\N	\N	\N
57ad9b18-f6b8-45d4-88cd-a247c974f3f0	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-06 17:49:58.605136+00	2026-12-07 03:27:56.469851+00	\N	aal1	\N	2026-12-07 03:27:56.469741	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	97.156.190.215	\N	\N	\N	\N	\N
9f17a903-bf86-4875-bbae-a01aa867b87b	8a8d9608-7063-4900-aed8-86620b0e7862	2026-12-07 03:28:01.852559+00	2026-12-07 03:28:01.852559+00	\N	aal1	\N	\N	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	97.156.190.215	\N	\N	\N	\N	\N
fb3d38d9-8fd8-4881-bf5b-b837fb91a9be	076d0450-9fed-4b09-9280-534348781e8f	2026-12-07 18:57:24.368157+00	2026-12-07 18:57:24.368157+00	\N	aal1	\N	\N	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
169cccb6-276f-46e0-98c2-5c93de11a463	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	2026-12-08 03:32:34.386256+00	2026-12-09 18:20:39.846635+00	\N	aal1	\N	2026-12-09 18:20:39.846519	Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1	23.155.177.253	\N	\N	\N	\N	\N
a05dcda9-2f63-446b-999d-ca86c2e043f2	076d0450-9fed-4b09-9280-534348781e8f	2026-12-10 17:31:50.020674+00	2026-12-11 04:08:04.538395+00	\N	aal1	\N	2026-12-11 04:08:04.538228	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
18f69e40-183a-40bd-9d0c-e7d82bc50275	076d0450-9fed-4b09-9280-534348781e8f	2026-12-11 04:08:06.915497+00	2026-12-11 04:08:06.915497+00	\N	aal1	\N	\N	Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36	107.5.247.47	\N	\N	\N	\N	\N
\.


--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.sso_domains (id, sso_provider_id, domain, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.sso_providers (id, resource_id, created_at, updated_at, disabled) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, invited_at, confirmation_token, confirmation_sent_at, recovery_token, recovery_sent_at, email_change_token_new, email_change, email_change_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, created_at, updated_at, phone, phone_confirmed_at, phone_change, phone_change_token, phone_change_sent_at, email_change_token_current, email_change_confirm_status, banned_until, reauthentication_token, reauthentication_sent_at, is_sso_user, deleted_at, is_anonymous) FROM stdin;
00000000-0000-0000-0000-000000000000	e502b67a-7403-4c1a-add8-e775fa654876	authenticated	authenticated	happyharmony90@gmail.com	$2a$10$6O/0jeuNs7Duz0YX6bVSI.OqYh9T8U1v8882OS59aIM.QG5cHuftK	2026-09-07 03:22:24.446981+00	\N		\N		\N			\N	2026-09-07 03:23:16.559716+00	{"provider": "email", "providers": ["email"]}	{"sub": "e502b67a-7403-4c1a-add8-e775fa654876", "email": "happyharmony90@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-09-07 03:22:24.401575+00	2026-12-02 11:54:37.103253+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	1ebc6224-54ce-43a5-a64b-a371aa604aa8	authenticated	authenticated	scarbaugh2000@gmail.com	$2a$10$XDsvxJ1wNpFlE4.MPdVIguzhKGem9rWrviSyNCA/06DDbEk0qC83u	2026-09-12 03:04:17.711202+00	\N		\N		\N			\N	2026-10-06 16:50:32.534512+00	{"provider": "email", "providers": ["email"]}	{"sub": "1ebc6224-54ce-43a5-a64b-a371aa604aa8", "email": "scarbaugh2000@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-09-12 03:04:17.684971+00	2026-11-14 15:00:17.091994+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	efc67408-bc8d-4c06-8c4e-c81a55203ed2	authenticated	authenticated	brojerome@me.com	$2a$10$HV7pI5gUTe3VDzc3wQqnK.KY.kC5OG21jXLB88BorbcW/P819Xd9y	2026-10-21 23:38:11.628348+00	\N		\N	f0266b069836e5c819603a0805fdbfec3bc7903c80d727a48537a47f	2026-10-21 23:38:12.273059+00			\N	2026-10-21 23:38:11.639394+00	{"provider": "email", "providers": ["email"]}	{"sub": "efc67408-bc8d-4c06-8c4e-c81a55203ed2", "email": "brojerome@me.com", "email_verified": true, "phone_verified": false}	\N	2026-10-21 23:38:11.584401+00	2026-10-21 23:38:13.450828+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	ce7a6a18-4876-4a99-b471-a9e350debf80	authenticated	authenticated	kevinclarkarizona@yahoo.com	$2a$10$e4aqkvYqf3QduGQbJetrqON2Lvstrqi0VeK4k7tSlAJ2JfWIo7KVK	2026-10-19 01:29:07.811498+00	\N		\N		\N			\N	2026-11-20 10:27:06.655877+00	{"provider": "email", "providers": ["email"]}	{"sub": "ce7a6a18-4876-4a99-b471-a9e350debf80", "email": "kevinclarkarizona@yahoo.com", "email_verified": true, "phone_verified": false}	\N	2026-10-19 01:29:07.763325+00	2026-11-22 07:47:50.945461+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	5be5d2fb-32b5-4cbc-9af3-704d7a441dba	authenticated	authenticated	stephanie@southbrucebaking.com	$2a$10$lkOLbh.JePAgrloRagX9K.vvuBVGhBzPAWuFhABHS/DY4ghmlEIQm	2026-10-22 22:43:06.070545+00	\N		\N		\N			\N	2026-10-22 22:44:44.945914+00	{"provider": "email", "providers": ["email"]}	{"sub": "5be5d2fb-32b5-4cbc-9af3-704d7a441dba", "email": "stephanie@southbrucebaking.com", "email_verified": true, "phone_verified": false}	\N	2026-10-22 22:43:06.025665+00	2026-10-23 03:03:45.56327+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	57980266-c960-4c62-b4ff-7f0f4980636e	authenticated	authenticated	rchphil@gmail.com	$2a$10$4VC/QwSZQVCqvwmTKvUbUu46BzstUafxG0Sr.fumZhZo/S0jPePJe	2026-10-08 23:48:41.991574+00	\N		\N		\N			\N	2026-10-08 23:55:13.810931+00	{"provider": "email", "providers": ["email"]}	{"email_verified": true}	\N	2026-10-08 23:48:41.976618+00	2026-10-08 23:55:13.821475+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	65274006-bd5a-4ab2-a3e9-79e649a484a4	authenticated	authenticated	palcivar93@gmail.com	$2a$10$MKIR2z9aqxDlnAJFajiyluxCnJwKC5MxXAQ8mvQdu31z3OjCIT4oa	2026-10-08 23:42:50.265532+00	\N		\N		\N			\N	2026-10-12 16:50:09.684917+00	{"provider": "email", "providers": ["email"]}	{"email_verified": true}	\N	2026-10-08 23:42:50.235081+00	2026-10-25 00:42:18.648332+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	authenticated	authenticated	edsondessaint@icloud.com	$2a$10$BEiZhr2COi91Go2WQhuww.1aS7Az9mX347pXdVKBRd/4puDCutSse	2026-10-17 01:42:47.123748+00	\N		\N		\N			\N	2026-10-17 01:47:44.00097+00	{"provider": "email", "providers": ["email"]}	{"sub": "cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca", "email": "edsondessaint@icloud.com", "email_verified": true, "phone_verified": false}	\N	2026-10-17 01:42:47.078469+00	2026-10-17 14:45:54.217123+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	authenticated	authenticated	nickwisda@gmail.com	$2a$10$my0DT2RRu/kIDgB6C9Z.P.cmcbxrFQ3icl45g/XJ42agh6eSkVdgS	2026-09-05 19:32:49.024267+00	\N		\N		\N			\N	2026-12-08 03:32:34.386129+00	{"provider": "email", "providers": ["email"]}	{"email_verified": true}	\N	2026-09-05 19:32:48.984869+00	2026-12-09 18:20:39.838333+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	bbcff4ff-63be-4133-953c-15b9844f2b84	authenticated	authenticated	zrgreer22@gmail.com	$2a$10$hcMpD9LJv/kdpdleGQXUh.yJDuKBk2lstx8Nr1YXzUNpqZSfoY3Yi	2026-09-06 02:58:10.550302+00	\N		\N		\N			\N	2026-11-08 01:46:19.245725+00	{"provider": "email", "providers": ["email"]}	{"sub": "bbcff4ff-63be-4133-953c-15b9844f2b84", "email": "zrgreer22@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-09-06 02:58:10.528361+00	2026-11-12 04:47:02.928477+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	f53a01aa-ef97-4713-811f-6526c8108e64	authenticated	authenticated	josephmarkdoherty1993@gmail.com	$2a$10$GnyZU5rxohLp0eC4UFwCtetHR0N2MVQt.v1dWSDrL16nCV/8jS1B2	2026-09-06 14:51:11.861252+00	\N		\N		\N			\N	2026-09-27 14:56:43.788248+00	{"provider": "email", "providers": ["email"]}	{"sub": "f53a01aa-ef97-4713-811f-6526c8108e64", "email": "josephmarkdoherty1993@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-09-06 14:51:11.817963+00	2026-12-11 02:32:09.714223+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	076d0450-9fed-4b09-9280-534348781e8f	authenticated	authenticated	brenanarntz7@gmail.com	$2a$10$sed/brtJILuWd4ji3jrqbuj85p4ZD6mUCEFoN8/1FAWNsrbRIHusO	2026-09-01 01:21:22.221669+00	\N		\N	b2865d6d1b799987b8f5251c6561480d780afde73804b110af49c37d	2026-11-12 06:17:26.440972+00			\N	2026-12-11 04:08:06.915384+00	{"provider": "email", "providers": ["email"]}	{"email_verified": true}	\N	2026-09-01 01:21:22.20343+00	2026-12-11 04:08:06.918777+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	0063b678-f74a-425d-91d8-371f120f2fd0	authenticated	authenticated	jamieadam16@gmail.com	$2a$10$AqOFM8P1jtZjc98kl.zeoOFuV7NLySIHaCkJ0cVjghFM/X4sSii52	2026-10-21 04:50:34.603106+00	\N		\N	c715feba910e7723af909ffabb075a8eb2e8a8dcf7e481e9f467fd95	2026-10-21 04:50:34.962591+00			\N	2026-10-21 04:50:34.612321+00	{"provider": "email", "providers": ["email"]}	{"sub": "0063b678-f74a-425d-91d8-371f120f2fd0", "email": "jamieadam16@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-10-21 04:50:34.562137+00	2026-10-21 04:50:35.97937+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	0cd6f25c-6691-4332-9095-7feb3ab290ed	authenticated	authenticated	breezem@live.com	$2a$10$rbve8LY1iu.1qoCbIW98qu4XrVsy0fpL2ULvUk3Le55lx/olfduIW	2026-10-21 04:52:55.790382+00	\N		\N	78b8a151e0721feafbd5458eaeb44cbe79e892518b286bacee486377	2026-10-21 04:52:56.06596+00			\N	2026-10-21 04:52:55.802991+00	{"provider": "email", "providers": ["email"]}	{"sub": "0cd6f25c-6691-4332-9095-7feb3ab290ed", "email": "breezem@live.com", "email_verified": true, "phone_verified": false}	\N	2026-10-21 04:52:55.743713+00	2026-10-21 04:52:56.779733+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	authenticated	authenticated	paulf441@gmail.com	$2a$10$LDo8hnLsbXTSUmGImMEig.aRGILV8co.fprb/nK5.YoFp0QvzZLZa	2026-12-01 23:28:44.692971+00	\N		\N		\N			\N	2026-12-01 23:29:42.996878+00	{"provider": "email", "providers": ["email"]}	{"email_verified": true}	\N	2026-12-01 23:28:44.664707+00	2026-12-01 23:29:43.000069+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	6ce40a69-f87b-49be-8ce5-2c9be555f45e	authenticated	authenticated	isaacwolfsite@gmail.com	$2a$10$FX3S7rSdhE.aHWa0ZH9YEOLcqOITHT1JqJA9xd03Mj13s/lpF0qHa	2026-10-26 01:18:14.697517+00	\N		\N		\N			\N	2026-10-26 14:45:12.022428+00	{"provider": "email", "providers": ["email"]}	{"sub": "6ce40a69-f87b-49be-8ce5-2c9be555f45e", "email": "isaacwolfsite@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-10-26 01:18:14.659736+00	2026-12-02 16:54:55.004159+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	authenticated	authenticated	everbe3@gmail.com	$2a$10$bYLlWtY3nAnk4iLsnUnzQuaQV1QHHaqiP8pfxDs.vdpcbVAg3REk2	2026-11-12 06:00:13.767991+00	\N		\N		\N			\N	2026-11-12 08:53:42.859704+00	{"provider": "email", "providers": ["email"]}	{"sub": "e6b82f53-8fce-4367-9ba9-e6dcd92c6a20", "email": "everbe3@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-11-12 06:00:13.754418+00	2026-11-12 08:53:42.92601+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	3d88e92c-8d4a-492e-8a3b-47008b9ffe55	authenticated	authenticated	estangg04@gmail.com	$2a$10$VWpJEtWE0ci1cWoB4aI0FOGcyMyecOFazf2j7dw0rjcB.VNTlhlI2	2026-10-25 01:43:23.342263+00	\N		\N		\N			\N	2026-11-01 04:30:30.752131+00	{"provider": "email", "providers": ["email"]}	{"sub": "3d88e92c-8d4a-492e-8a3b-47008b9ffe55", "email": "estangg04@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-10-25 01:43:23.313863+00	2026-11-15 07:26:43.381588+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	8a8d9608-7063-4900-aed8-86620b0e7862	authenticated	authenticated	bbeck6182@gmail.com	$2a$10$3t8DVxF9KCX2enSC2reWouqN6LwuP7P1/Bs8KiwYRWGrmN2/cB9kK	2026-12-06 01:58:21.7385+00	\N		\N		\N			\N	2026-12-07 03:28:01.898373+00	{"provider": "email", "providers": ["email"]}	{"sub": "8a8d9608-7063-4900-aed8-86620b0e7862", "email": "bbeck6182@gmail.com", "email_verified": true, "phone_verified": false}	\N	2026-12-06 01:58:21.704916+00	2026-12-09 22:41:05.112489+00	\N	\N			\N		0	\N		\N	f	\N	f
00000000-0000-0000-0000-000000000000	5f4fd90c-8048-4c50-9794-f17cec2fccb8	authenticated	authenticated	raymondarntz@yahoo.com	$2a$10$jvtsQXzzIjvtGITFw1VxNuTcYJWVW5EBO3vUc6yUXsJuEkTwFuwcC	2026-11-23 02:34:55.758446+00	\N		\N		\N			\N	2026-11-23 02:40:48.849858+00	{"provider": "email", "providers": ["email"]}	{"sub": "5f4fd90c-8048-4c50-9794-f17cec2fccb8", "email": "raymondarntz@yahoo.com", "email_verified": true, "phone_verified": false}	\N	2026-11-23 02:34:55.727751+00	2026-11-24 00:48:01.985961+00	\N	\N			\N		0	\N		\N	f	\N	f
\.


--
-- Data for Name: webauthn_challenges; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.webauthn_challenges (id, user_id, challenge_type, session_data, created_at, expires_at) FROM stdin;
\.


--
-- Data for Name: webauthn_credentials; Type: TABLE DATA; Schema: auth; Owner: -
--

COPY auth.webauthn_credentials (id, user_id, credential_id, public_key, attestation_type, aaguid, sign_count, transports, backup_eligible, backed_up, friendly_name, created_at, updated_at, last_used_at) FROM stdin;
\.


--
-- Data for Name: admin_group_categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.admin_group_categories (group_id, needgod_net, updated_at) FROM stdin;
group_5sojjpavz5lpo2xzbkst	t	2026-10-22 15:40:21.54+00
colorado	t	2026-10-22 15:40:24.1+00
group_nhfe4z6zjt4qnckhuz5d	t	2026-10-22 15:40:26.068+00
group_lz5ej9j9tamg066buegq	t	2026-10-22 15:40:28.156+00
group_4cdzl5x32a4rzea6jeff	t	2026-10-22 15:40:30.821+00
metro_ministry	t	2026-10-22 15:40:32.469+00
mid_michigan	t	2026-10-22 15:40:34.341+00
group_l0k17v26qf071ptygdel	t	2026-10-22 15:40:37.582+00
pennsylvania	t	2026-10-22 15:40:39.822+00
group_9pgwxuwepk1om9vv5kad	t	2026-10-22 22:43:05.674+00
group_np4adjurfdovfsqflfia	t	2026-10-25 01:43:22.326+00
group_1pyfmw15gyurxekdl67t	t	2026-10-26 01:18:12.61+00
group_29ocin6xs3bpaj1iz4d8	t	2026-11-12 06:00:14.063+00
group_badd635833514a2b86559b863f06aa7d	t	2026-12-01 23:28:45.265021+00
\.


--
-- Data for Name: chat_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.chat_logs (id, group_id, author_id, person_name, log_date, evangelists, progress, heard_gospel_count, professed_count, notes, photo_url, created_at, updated_at, location) FROM stdin;
1788987871646	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Ari and friend	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	7	2	1	Ari(male) and lady friend, Ari was trusting in works but came to quickly grasp and believe The Gospel, professing faith, his friend lost interest but got to hear, praise God!	\N	2026-09-09 21:04:32.135345+00	2026-09-09 21:07:10.747+00	Central Park
1788988477308	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Ray	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	5	1	0	one of the hardest chats i could ever have because i have a weak stomach..i always see Ray around town and pray for him, and have tried talking to him in the past, even given him tracts, but physically, he has something going on with his face, i think he got it from chewing tobacco, his cheek is puffed up and looks infected, he drools a lot/has drainage and still uses chew all the while blood comes out as he drools as well, this might be tmi, but this was literally the hardest chat ever because i almost threw up 5 times and had to apologize to him because i could not control my reflexes to this. i love Ray and want to see him in heaven but that was hard and also i had to keep getting closer to him because it was hard to hear him, he wasn't understanding well and i was able to share The Gospel with him but had to move on..may God save him! 		2026-09-09 21:14:37.639323+00	2026-09-09 21:14:37.639323+00	Central Park
1788988680437	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Tami	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	5	1	0	Tami was a talker and i labeled my notes as "storytime with Tami" because it was really hard to stick to the script. she said she was an orthodox witch, was able to get through The Gospel and some checking questions but she has a mixed bag of ideas..she left to go meet her husband who proclaims to be an atheist because God didn't answer his prayers. gave her a tract and a hwktGeawim tract for him..may God bring them from darkness into the light!		2026-09-09 21:18:00.650479+00	2026-09-09 21:18:00.650479+00	Central Park
1788988780610	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Steve	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	7	1	1	wow praise God! just came around to see Steve resting on a bench and thought he would be able to go to heaven because he was a good person but wasn't 100% sure of heaven. got to go through The Script and he quickly came to understand The Gospel and came to profess faith, praise God!!		2026-09-09 21:19:40.828425+00	2026-09-09 21:19:40.828425+00	Central Park
1789173902963	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Chris	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Believed you get to heaven based on the commandments. Came to believe the gospel.		2026-09-12 00:45:02.963+00	2026-09-12 00:45:04.2206+00	Aurora Metro
1789174982258	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Shakaynia	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Thought that she was a good person - interrupted by her catching train - gave her a tract - may God open her eyes		2026-09-12 01:03:02.258+00	2026-09-12 01:03:02.63516+00	Aurora Metro
1789175281925	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Usbando	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	8	0	0			2026-09-12 01:08:01.925+00	2026-09-12 01:08:02.796123+00	Aurora Meteo
bb72ecf5	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Garrett and Adrianna	2026-05-17	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	Garrett is a professing believer, while his girlfriend is trusting in her works. She said she is sure she won't get to heaven until she starts following Jesus's commands. She rejected good news.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Church
ebb039fe	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Joe Doherty	2026-05-25	{f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Joey’s House
2a1ed1e8	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tim	2026-05-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	3	0	0	Thought asking for forgiveness was how to receive it. Professing Christian but don't think he understood gospel. Got defensive and had to catch bus	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
dc2b273c	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	John	2026-05-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	1	0	Previous catholic	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
b778a87d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Kenneth	2026-05-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	5	1	0	Mormon, trusting in works.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
4cbbd398	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Mason, Ewheezy, and other guy	2026-05-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Ewheezy was a repeat. Mason heard the good news but rejected it.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
645a245a	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Couple at bus stop	2026-05-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	Had to leave, I think we made them miss their bus. They heard the good news.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
ea62ba22	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Nathan	2026-05-31	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Mormon inquirer. Super receptive. All checking questions right. !	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Out in deez streetz
9a0fabd2	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Linda	2026-06-04	{076d0450-9fed-4b09-9280-534348781e8f}	5	1	0	Thought she would go to heaven for being a good person. Heard the good news of Jesus. I gave her a ride home, it was short so didn't get to finish conversation. She didn't want to stay and talk.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	My car in Burton
11ca16e7	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Steve & Pam	2026-06-13	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	Conversation with a couple who have a really tough situation at home. One seemed to be trusting in works still but one seemed to get it.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
18d1809c	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Carl and Mackenzie	2026-06-13	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	Trusting in works but got hear the gospel and then left.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Frankenmuth
dbd653fe	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bob & Roxie	2026-06-13	{076d0450-9fed-4b09-9280-534348781e8f}	5	2	0	Professing Christians, decent answers at first but seems to think we could lose salvation based on future sin.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Frankenmuth
271cb021	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Shannon and Charlie	2026-06-13	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	2	0	Seemed to understand the gospel but not totally sure	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Frankenmuth
5b3dff30	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tim & Kim	2026-06-13	{076d0450-9fed-4b09-9280-534348781e8f}	7	2	2	Professing believers but thought works played a part. Now professing faith in Jesus alone.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Frankenmuth
7c69cf82	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jeremy or Nathan?	2026-06-13	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	1	0	Reasonable guy learning about Christianity. Heard gospel.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
6b306f75	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Angry Couple	2026-06-13	{076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	Thought they'd go to heaven for being good and thought Jesus himself was sinful.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Frankenmuth
ee7017a6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	matty - spam caller	2026-06-16	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	agnostic to faith	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
a5d4564e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	kevin	2026-06-16	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	1	0	spam caller. agnostic with great quetsions.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
91d49635	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Nathan and Brad, Steve	2026-06-26	{076d0450-9fed-4b09-9280-534348781e8f}	7	3	2	2 teenage boys. Understood and professed faith. I was super nervous because there were some other people listening to me talk to them. They didn't seem psyched but they understood. Steve was someone who was listening I briefly talked to him after to check what he thought. Sounded like he was trusting in himself, so I encouraged him to trust in Jesus, handed out some tracts and left.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Virginia Campground
8a4f957f	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	John	2026-06-28	{076d0450-9fed-4b09-9280-534348781e8f}	2	0	0	Initially was just going to hand him a tract but he wouldn't accept it. Then he pretty much started conversation. Asked me how I knew we weren't in the afterlife already. Got through law before he had to leave. Referred him to needgod.net	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Ohio gas station
9700407a	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Spiderman	2026-07-03	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	3	0	0	Claimed to have just left a church event. He was distracted and said he needed to go get money to pay rent so he couldn't talk, but then we saw him a few minutes later riding his skateboard around and talking to people. Maybe just didnt want to talk.	Chats_Images/9700407a.Photo.214200.jpg	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
d7172587	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Demarcus	2026-07-03	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	5	1	0	He was super distracted the whole time and kept saying something about two Cs, whatever that means. We encouraged him to trust in Jesus alone so he doesn't have to be concerned about going to hell anymore.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
b89381bc	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Police officer	2026-07-03	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0	We were in the law with him. He didn't seem to understand how someone would always deserve a punishment if they broke a law. A fence ended up blowing over at carnival, he had to go to help.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
cd604ef5	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	DJ, EJ, Jordan, and 3 others	2026-07-03	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	6	6	We were talking to 2 kids initially, then their friend showed up, then 3 more friends showed up. They all understood and professed faith, we gave them tracts, invited them to Eastgate, and encouraged them to read John.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
d4632026	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tristan and two friends	2026-07-03	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	6	3	0	It was super hard to hear them with the cars and how quiet they talked. I gave one who said he didn't have a Bible the Gospel of John. Can't remember if any of the professed or not.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint
c6fb09de	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Michael	2026-07-04	{076d0450-9fed-4b09-9280-534348781e8f}	5	1	0	Fiancé of Haley's cousin. Professing Christian who said he was 50% sure. I got to the assurance part and he understood the logic so i encouraged him to trust Jesus 100% so he can be sure. He started walking away, didn't want to talk any further.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Haleys aunt and uncles house
2c32a163	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Terry	2026-07-14	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Someone I was doing a drywall job for. He mentioned that he was a Christian so I asked him some checking questions. He seemed to understand the Gospel	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
3c92fbe8	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Carter and Monique	2026-07-11	{076d0450-9fed-4b09-9280-534348781e8f}	6	2	0	My brother and his girlfriend. Shared Gospel with them but they both still seemed unsure. Also encouraging them to stop living together until they get married.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
7214a34b	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Larry	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Great chat! Homeless man who was super humble. He understood the Gospel and believed it	Chats_Images/7214a34b.Photo.150544.jpg	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
49fbdff1	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Janesha	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Came to understand gospel.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
812a311a	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Rae	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	6	1	0	She wasn't sure if there was a God but got through the script with her understanding. She just said she wasn't sure about it all. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
813d2877	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Curly	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Trusting in works but came to trust in Jesus alone. Was very appreciative of the chat.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
a058c672	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Two people on bench	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0	Two men, one was a transgender. I was talking to the trans person and got to the law. He kept wanting to say God forgives and I said yes he does but we need to acknowledge that we need forgiveness to get it. He ran away.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
f4d0c645	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ron	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Was a professing Christian but was trusting in his current lifestyle. We applied the law to see if his lifestyle was good enough. We shared Gospel and he was thankful for the good news.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
0fe18728	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Rick	2026-07-18	{076d0450-9fed-4b09-9280-534348781e8f}	7	1	1	My neighbor. Shared the Gospel with him when I got home from evangelizing. I didn't ask him all the questions but he understood and said he would believe.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Brenan's House
463959db	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Josh	2026-07-20	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Friend of mine who left Michigan to go to California to become a pastor at a Oneness Pentecostal church. He said he was doing a mission to Nigeria. I called him up to clarify the Gospel and Trinity. Sounds like he has already rejected Oneness teaching on how to be saved and trusts in Jesus alone and even is teetering closer to Trinity beliefs.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
2fa6b321	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tanner ? Selah	2026-07-21	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	Thought he deserved heaven apart from forgiveness. Pastor wife pulled them away- I guess they had an appt?	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Anchor
d92c3e56	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Shawna and Jason	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
44dcde61	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Nancy and her friend	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Friends of my friends. They both seemed to have a great understanding of the Gospel.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
277832c6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Amir and Aidan	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	2 young dudes. Super open. Understood the Gospel and said they'd trust in Jesus. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
527febf8	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	David and Beverly	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	1	He was a Methodist minister. She didn't talk much. He took forever to mention Jesus as part of the reason he'd go to heaven. He said multiple times obedience is require but then backtracked. I'm not sure what he actually believed but by the end he was agreeing with us.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
1e6fecc4	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	2 dudes	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	2	0	They had just talked to someone I know about Jesus and were still trusting in works. We clarified with them before they had to go. Praying they understood and put their trust in Jesus.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
32f039e2	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Two girls	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	Didn't get their names. One was atheist and other believed in God. I spent most of the time convincing the atheist but I got the Gospel. Hopefully they trust in Jesus.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
eb8eb8ab	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Paul	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	Friend of mine. Honestly. Couldn't tell if he understands the Gospel or not but he says it's not of works.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
4bf37d70	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Nick	2026-08-23	{f53a01aa-ef97-4713-811f-6526c8108e64}	8	0	0	Visitor at church	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Church
41527b14	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	John and Latiqua??	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	Boyfriend and girlfriend I'm guessing. Super open. They both understood and professed faith. Poor guy had his burger get cold while we were chatting but a good tradeoff to hear the message of salvation.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
5b3dc96e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Catholic guy and wife	2026-07-24	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	He kept saying he agreed with us but then kept insisting that his works play a part in getting him to heaven. He mentioned mortal sins. Guessing he's a cradle catholic but not lractinf anymore.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Saginaw
b28f93da	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Eli	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Atheist who didn’t want to believe in God so he could live how he wants.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
4c9698f4	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Mike and Janet	2026-07-31	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	Started talking to Janet first. She believed that we’re in purgatory right now. Mike came and thought it was wrong to tell people what to believe. He ended the conversation but hears the gospel.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
523d8636	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	John	2026-07-31	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Heard the gospel but had to leave after that.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
62120176	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tom	2026-07-31	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	2	0	0	Had weird beliefs about the afterlife and the existence of God. Couldnt get him to concede the existence of a creator that cared about how we lived. Was hard to transition into the law from there. Has to leave conversation before hearing the gospel. Took a tract.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
e8092c22	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Kim and Jackie	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f}	7	2	2	Catholics, did not understand how they weren't trusting in Jesus to begin with. By the end they acknowledged the Catholic Church is not a good place to go. I recommended they try out Anchor Church in Howell	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
64004554	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Haley and Kevin	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f}	7	2	1	Kevin wasn't fully convinced God exists, Haley seemed to be a professing Christian before but now is trusting in Jesus alone.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
c8330fea	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Cory	2026-07-31	{f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	1	0	Seemed like he wanted to earn his way to heaven, confused about grace	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
56748caf	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Destiny and Taya	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64}	7	2	2	Two girls	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
01d5c602	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Kim and Husband	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64}	4	2	0	They had to go but thought they were good people	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
e981705b	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Phil and Jalee	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64}	7	2	2	Super great chat with this young couple. He had a cross around his neck but they both thought being good. They heard and professed to believe.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
4ef7f952	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Catholic couple	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	1	Trusted in their keeping of the 10 commandments	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
cff6306b	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Joy	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	0	0	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
713fa44e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Fella in green shirt	2026-07-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Couldn’t talk long. Seemed like he had a special needs kid. Mentioned trusting in Jesus but wasn’t 100% sure he was going to heaven.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
09f65e1f	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Greg marketplace guy	2026-08-04	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Receptive smooth chat. Seemed to have faith at end. Want to ask more checking questions but he was chatty and had to go	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	My porch
c9df0076	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jack and Taylor	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	Young couple, they were super open. One was a professing Christian and the other had a cross around his neck.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
70d4518d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lajohn and Avery	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	1	Great conversation. I think he understood, she didn't seem to. She said she agreed but near the end of the conversation she back tracked and rejected the message.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
ea4647c8	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	2 girls	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	2	0	They were very resistant. Didn't want to believe they were bad people and though most people are good and will go to heaven.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
27011f2d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Daniel(or Garrett) and Jack	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	Pretty resistant to the message. Didn't want to concede anything. Shared the Gospel but they still weren't sure. I told them to take it seriously and to look into the evidence for Jesus.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
5395cef6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Robert?	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Super reasonable young man. Initially was agnostic, thought heaven and a creator were unlikely.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
ae3fa72c	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Three girls	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	3	3	Skeptical at first. Super open later. Ended up having to leave before conversation was fully complete but they definitely understood.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
5d967ea9	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lutheran couple	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	2	0	Initially gave a good answer but then said baptism is required. Angry at our challenging then	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
b5efdf3d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Riley	2026-08-07	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	He was a professing Christian attending a church that Nick used to attend but left because of an unclear Gospel. Riley did not understand the Gospel message but came to understand during the conversation.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell
c0f172ac	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Daquan	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Police officer, heard and believed the Gospel today	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
e5ea2fe4	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Twan and Christian	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	2	0	They understood the message but didn't want to change their minds right there. They wanted to look into the evidence more. Praying they don't delay and put their trust in Jesus.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
e9f0e0fa	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Deon and 2 kids	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	3	0	Thought he was godly but heard the Gospel. May he trust in Jesus	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
1796679929734	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ubong (Nigerian dude) 	2026-12-07	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	He thought he was going to heaven partly because he was walking in obedience. He told me he doesn't sin anymore. I encouraged him to trust in Jesus alone.\n\nMy friend who traveled to Nigeria met him and he sent me a request so I checked Gospel with him over text message then called him. \n\nHe told me he was a pastor. Praying he changes his mind and leads his church the right way		2026-12-07 21:45:29.734+00	2026-12-07 21:45:30.534886+00	
9cac88dd	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ben & Poncho	2026-08-22	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	7	2	2	Professing Christians trusting partly in works	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
d478c1b5	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Atheist old guy	2026-08-22	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	1	0	0	Wanted to think believing in a creator was foolishness.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
3f5b3fa6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Angus	2026-08-22	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	6	1	0	Really great chat though he didn't profess. He had lots of a great questions and was very rational.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
7862d296	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Pool boy dude lifeguard	2026-08-22	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	1	0	Unsure of heaven. Not understanding yet needs further talk. W Stephanie	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Hotel in London
dd5a9e2f	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Barrel and Earl	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
554abf44	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Christian couple	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	Seemed to understand gospel, said some weird things but seemed solid on gospel. They had to go before we could talk more	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
d01d78c2	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Atheist dude	2026-08-14	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64}	1	0	0	Pretty disrespectful and unreasonable. He brought up cause and effect and the essentially recanted when we applied that to the universe.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Flint (Back to the Bricks)
d203993d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Eli and friend young guys	2026-08-16	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	2	0	Agnostics to faith but they seems unsure but they understood	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell melon fest
eefbdbdb	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Emily	2026-08-16	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	She was saying weird things like putting on Jesus's clothes and that the anti christ is fraudulent. We pleaded with her to put her trust in Jesus but she said she'd rather take the punishment herself.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Church
cc27d7e6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Andre	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	8	0	0	First chat in Canada and we came across a believer. He nailed the checking questions. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
535c9094	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Gin-Tae and Young-Tae	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	7	2	2	Really good chat with these young korean dudes. They were occasionally attending a Catholic church. They professed faith and we encouraged them to find a different church that doesn't teach a works-based gospel. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
f41ab188	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Gabby	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	6	1	0	Super great chat with this young girl. At first she seemed pretty resistant and weirded out but by the end she was seriously considering. She didn't profess faith but I believe she did change her mind about many things during the conversation. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
b4670752	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Couple	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	5	1	0	Didn't believe God existed first	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
8c3632b4	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Andy	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	6	1	0	Really great conversation with a dude we very much expected to not be receptive. He was very kind and open-minded. He wasn't willing to change his mind right then and there but was willing to read the Gospel of John. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
fa1b9421	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	William	2026-08-21	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	1	0	Nice and receptive. But just something was holding him back from believing.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
cfdb9af6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	2 drunk young dudes	2026-08-21	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	2	0	They took it seriously, but I had to go. I think they were convinced, but they did not profess just yet. Stephanie there too	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
75571dff	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Mossom and Kieran	2026-08-22	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	6	2	0	Hindus whose beliefs were illusive. We pleaded with them to consider objective evidence rather than what they think they have felt in meditation and prayer. 	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown London
c2f046a7	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lady in red	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	Felix. We were just getting to the Gospel and she just took off. She seemed like she was on some sort of drugs. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789010938622_qoyoz24.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:28:59.17+00	Downtown London
49c584b3	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Muslims dudes, one names Sayed	2026-08-21	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	He was the most knowledgeable Muslim I've met. He just wanted to argue about different doctrines. I tried sharing the way to get to heaven. He didn't see that there was no justice being done in Islam	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789010954744_a2458fc.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:29:15.356+00	Downtown London
755b925e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Atheist engineer	2026-08-22	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	1	0	0	He seemed to be a pretty rational guy until it came to the beginning of the universe. He was content with believing that 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789011004877_0g9eezg.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:30:05.741+00	Downtown London
d4b5e356	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	David	2026-08-23	{076d0450-9fed-4b09-9280-534348781e8f}	6	1	0	He said 70% sure he'd go to heaven. I asked him why the lack. He mentioned because he wasn't living the way that he thinks he ought to as a Christian. I encouraged him it has nothing to do with that when we have Jesus. Encouraged him to trust 100% in Jesus. He wasn't fully convinced but he was genuinely thinking.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Church in London Ontario
4de37da8	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Xavier	2026-08-23	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,5be5d2fb-32b5-4cbc-9af3-704d7a441dba}	8	0	0	At church in Canada. Articulated things bad but I think he was 8. Convo helped tho	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Canada church
fda01b37	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Cody Riley	2026-08-28	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	2	0	Two young guys, they were distracted, and it was kind of too loud maybe for them. Trusting in themselves. Was pleading with them to not trust in themselves at all.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
2a2a98c7	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bryce and Josh	2026-08-28	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	2	0	It was a good chat with this young couple but she ended the conversation prematurely. It sounded like they weren't convinced but they appreciated us sharing.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
361c794a	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Elijah and Ezra (Abortion Abolitionists)	2026-08-28	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	2	0	They were out there to spread awareness about abortion and do some open air preaching. Ezra may be solid on the Gospel. His friend Elijah, I initially thought was solid on the Gospel until I asked him the sin again question and he said, it depends on the sin. He thought some sins could separate us from God even if you still trust in Jesus. He was unwilling to change his mind on this. I warned him that this is a false Gospel but he was not willing to receive it.\n\nHe also thought repentance meant a change of behavior.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
846c04c6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bob and Peggy	2026-08-28	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	They were a super kind older couple. They believed some facts about Jesus but thought they'd get to heaven by being good. They received the Gospel with joy.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
4e88fdd9	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Christian	2026-08-28	{076d0450-9fed-4b09-9280-534348781e8f,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Super good chat with one of the band members. He was trusting partly in his works and not in Jesus alone. He received the message with joy!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
5ef0127d	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Caleb	2026-08-28	{076d0450-9fed-4b09-9280-534348781e8f}	5	1	0	Seemed to understand Gospel but didn't get through all checking questions. He mainly wanted to critique the signs some other people were using.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Howell Concert
dcb12767	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Elizabeth	2026-08-29	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Maybe some mental limitations	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
dcc2fc1c	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ulonda	2026-08-29	{f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Homeless person trusting in works. Not sure if she understood the message. Professed faith though.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
3c5cd7f3	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Derrick	2026-08-29	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Gentleman at the bus stop smoking a cigarette. Pretty open to the gospel message but had to leave before getting to the checking question.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
eed32210	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Dawson	2026-08-29	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	7	1	1	Young kid reading a comic	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
0842ba51	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jason	2026-08-29	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	1	0	Claimed to be a pastor but had super strange beliefs regarding the Bible.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
6e9d4927	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Homeless pot smoker	2026-08-29	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	2	0	0	Tried to get a conversation started with this fella but he just wanted us to buy him food. Didn’t answer a single question we asked. He rolled his own joint with a receipt and brown paper bag he picked up in a parking lot.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Downtown Flint
29f85ec4	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jordan	2026-08-29	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	6	1	0	Agnostic. Receptive friendly. He saw the logic but didn’t seem to be believing. I shoulda pressed him but I wussed out.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Nick house marketplace
960ada5f	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	TJ fb marketplace buyer	2026-09-01	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	Maybe saved already tho talking about his dreams and feelings, mysticism, church history, and feeling Jesus hand on shoulder and entertaining Catholic and Orthodox Churches.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
d0f7d3b8	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Solomon	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
f3cd77ac	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Black guy with black shirt last talk	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Left early and said it’s not that easy	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
7915cfd6	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Bus driver	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	0	0	0	Said he’s already a Christian didn’t want to hear gospel	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
ad1988a7	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Dude walking by at train station	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	0	0	0	Didn’t want to hear it	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
7f4f943d	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Lawrence	2026-08-14	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Stanley Marketplace
6d166ed9	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Aiden	2026-08-14	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
48344ad8	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Brandon and katheren	2026-08-14	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	2	0	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
192a774b	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Kenny	2026-08-14	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Stanley marketplace
62468655	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Indian guy	2026-08-21	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Didnt want Jesus’ gift	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Train station
95068bf3	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Girl with blessed hat	2026-08-21	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Believed God doesnt punish people who break his law	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Train station
7d0cddeb	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Micheal	2026-08-28	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Colfax station
bab2b27d	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Terry	2026-08-28	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Wants to pay for her own sins	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Colfax station
5504036d	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Drew	2026-08-28	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
29c848bf	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	John	2026-08-28	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Taco Bell hat	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Aurora metro station
8fb79b63	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Olaqwe	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
fa5f294d	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Lurch	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	6	1	0	Catholic who thinks he’s not worthy	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
1788988939877	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Blue	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	he was in from Georgia and said he will be in all week and would love to chat more, but said he was a muslim who believed in reincarnation, asked some good questions but ended up saying he would like to be on his phone until he had to leave, i asked if i could say one more thing and gave him a quick glance of The Gospel and how Jesus offered to die for his sin as a free gift. i offered him a tract and he took like 5 different kinds, may he read them and may God direct him to the truth, that Jesus is the only way! in Jesus' Name, amen		2026-09-09 21:22:20.174054+00	2026-09-09 21:22:20.174054+00	Central Park
45033300	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Z	2026-08-22	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	7	1	1	He showed up the day prior and was with some muslim friends. I assumed he was a Muslim as well because he argued about the divine name being Allah in Arabic. Turns out he was a professing Christian, he was so close to being an 8 but didn't understand that it had nothing to do with good works at all. We clarified and he was thankful. Said that he'd start living in faith!	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789011083913_kcw2eo9.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:31:24.586+00	Downtown London
d208c73c	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Couple	2026-08-21	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	Couple that seemed to be understanding the logic but then left because "they both had gay brothers" so they were choosing not to practice religion. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789010924652_y4l7631.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:28:45.146+00	Downtown London
b53dc4a6	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Crazy funny lady	2026-08-21	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	2	0	0	She started praying for our absolution like she was a catholic priest. Everytime we mentioned Jesus she was like no, no.	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789010906324_n1oc3mm.jpg	2026-09-02 20:48:18.230718+00	2026-09-10 03:30:59.801+00	Downtown London
1789176134559	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Kent	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	Had to get to train - Catholicism caused him to be in unbelief - told him it is deception - able to give him a tract 		2026-09-12 01:22:14.559+00	2026-09-12 01:22:15.808801+00	Aurora metro 
1789177159170	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Meharie	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Came to believe the gospel - language barrier		2026-09-12 01:39:19.17+00	2026-09-12 01:39:20.135777+00	Aurora Metro
1706fafe	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Jasmine	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Crying mom who needed to hear it	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
3fba8515	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Elijah	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	So encouraged	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
24c2a547	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Joseph	2026-09-04	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	NULL	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	\N
1788717348440	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Julien and Rosie 	2026-09-06	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	1	0	Catholics, who are hung up on purgatory and earning heaven. Didn’t want it to be a gift and didn’t want to rely on scripture but rather on Catholic Saints.		2026-09-06 17:55:49.046477+00	2026-09-06 17:55:49.046477+00	Howell farmers market 
1788717682317	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Woodshop vendor 	2026-09-06	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	2	0	0	Traditionally Catholic, but is very skeptical about heaven and Hell or afterlife and he thinks that he’s been a great person because he hasn’t murdered anybody		2026-09-06 18:01:23.37746+00	2026-09-06 18:01:23.37746+00	Howell farmers market 
1788717234172	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Sarah Hawkins 	2026-09-06	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Was trusting in self before and she ended up seeing that. She doesn’t want to attend church tho and hesitant about reading Bible \n\nShe seem to understand the message, but at the same time she seemed\n flippant or insincere	\N	2026-09-06 17:53:54.81091+00	2026-09-06 18:06:00.556+00	Farmers market howell 
1788988009846	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	guy and catholic wife	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	7	2	1	husband was 100% sure of heaven, quoted Ephesians 2:8+9 and his wife didn't know if she would go to heaven because of her works, was able to help her see(by God's grace) and she came to truat in Jesus today, praise God!		2026-09-09 21:06:50.765577+00	2026-09-09 21:06:50.765577+00	Central Park
ef1ff990	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	denise or derrise	2026-08-30	{"Michaela Y"}	4	1	0	astrology counselor ~ believes the planets determine how to work through to people’s hardships. thinks Christianity and astrology has connections, all religion is just different means of getting close to God and connection between souls and spirit. She calls herself a Christian because she believes she’s close to God and does good things.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
c69260a0	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	sarah	2026-08-30	{"Michaela Y"}	0	0	0	didn’t want to talk but getting a haircut for a funeral	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
d61b05d8	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Rick	2026-08-30	{"Michaela Y"}	6	1	0	believes he’s already in heaven, faith by good works, talked a lot about good and evil, we think a jehovah witness told him only a certain number of people can go into heaven. he grew up in church in alabama so he has some background on what the Bible says. has hearing issues and i think cataracts	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
57feba98	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Canon	2026-07-31	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	seemed to have a basic of understanding but was trusting partially in his good works. initially said God would let he it heaven because God has helped him throughout his life and was 70% sure of heaven. came to seem to understand and profess faith in Jesus alone for salvation and being 100% sure.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
1789177930910	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Travis and Elisha 	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	2	2	Both believed doing more sins sends you to Hell but came to believe Jesus did it all today	\N	2026-09-12 01:52:10.91+00	2026-09-12 01:52:39.901+00	Aurora Metro
1789179226759	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Kelly	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Believed in Odin/greek mythology heaven but I prayed with him to soften his heart		2026-09-12 02:13:46.759+00	2026-09-12 02:13:48.005206+00	Aurora metro
1789174796626	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Zeo	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	Didn’t believe in anything but had to leave. Challenged his thoughts, hopefully he thinks about it	\N	2026-09-12 00:59:56.626+00	2026-09-12 02:14:31.06+00	Aurora Metro
1789180157918	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Junior	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Quick conversation - given tract		2026-09-12 02:29:17.918+00	2026-09-12 02:29:18.754939+00	
1789184044944	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Richard	2026-09-12	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1			2026-09-12 03:34:04.944+00	2026-09-12 03:34:05.752892+00	Aurora Metro
1791644992318	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	2 ladies	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	6	1	0		\N	2026-10-10 15:09:52.318+00	2026-10-10 15:56:43.064+00	Downtown Flint
0931059e	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Justin	2026-07-31	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	was trusting in his works and said he was above 50% sure but not 100%. came to seem to understand and profess faith in Jesus alone for salvation and 100% sure of heaven! praise God!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
787c5e08	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Eden	2026-07-31	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	was trusting in asking good for forgiveness (miss understanding of repentance) and being sorry for sin and was 95% sure do heaven because of needing to ask for forgiveness. seemed to come to understand the gospel and profess faith in Jesus alone for salvation and said he is 100% sure. said that the convo helped clear up things that were muddy on how sure we can be. praise God!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
d6d88187	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Wesley	2026-07-31	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	seemed to have a basic understand of christianity but was only 80% sure he was going to heaven and it was because he wasn’t sure if there was other things you need to do and thought heaven being a free gift through faith was “too easy” or “too good to be true”. but seemed to come to understand the gospel of grace and profess faith in Jesus alone for salvation! praise God!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
fda47b69	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Chumi	2026-07-31	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	6	1	0	trusting in works and was 30% sure of heaven. seemed to be understand the gospel but he said he wasn’t really sure if he was trusting	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
3274c931	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Chudi	2026-08-01	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	was trusting in a faith plus works gospel, agreeing that he was like the 50 50 example but came to profess faith in Jesus alone for salvation and said he is 100% because Jesus paid for his sins! praise God!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
fb9df4c8	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Emmanuel	2026-08-02	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	6	1	0	seemed to have an understanding of the gospel but may have been partially trusting in his obedience. talked about how it’s not our obedience that gets us into heaven but Jesus’ obedience. originally said he wasn’t 80% but after talking understood how we could be 100%	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	NorthBay
a686b583	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bus stop guy 2	2026-04-18	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	0	1	Works to faith. Receptive	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
669ffd61	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Bolu	2026-08-24	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	7	1	1	was seeming to be trusting in being Christ-like and following God’s rule. Also thought you needed to “repent” - which he meant be remorseful and ask for forgiveness. he seemed to come to understand and profess faith Jesus alone for salvation! praise God!	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Nancy Dacek Pickleball Courts
35b2926e	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	Bobby and Mari	2026-08-30	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	4	2	0	seemed to be convinced by the law and wanted to think doing good if the future is what Jesus came to teach mainly	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
0031677d	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	3 girls in a cult	2026-08-30	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	3	0	0	world mission society church of god cult. they said that you have to take part in their church’s passover. and have to be baptized and be part of their church. also mentioned needing to “repent” which she meant ask God for forgiveness. believe that Jesus already came back and is a man in korea	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
8caa9a22	metro_ministry	1ebc6224-54ce-43a5-a64b-a371aa604aa8	2 young girls	2026-08-30	{1ebc6224-54ce-43a5-a64b-a371aa604aa8}	1	0	0	didn’t believe in God and was unsure what happened after life. had to leave	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 20:48:18.230718+00	Downtown Bethesda
1789226390507	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	John 	2026-09-12	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	He said he would get to heaven by staying prayed up initially. Now was trusting in Jesus alone but didn't want to admit he changed his mind. 	\N	2026-09-12 15:19:50.507+00	2026-09-12 20:43:40.505+00	Downtown Flint
1789221429032	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Toby & Ken & Todd	2026-09-12	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	8	0	0	I believe they all understood the Gospel already. Two guys were slightly gray on whether asking for forgiveness was required but seemed to understand that it wouldnt be when I asked them if someone trusted and died without asking. 	\N	2026-09-12 13:57:09.032+00	2026-09-12 20:46:34.164+00	Downtown Flint
1789246117632	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bikers name I forgot	2026-09-12	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Honestly not sure what in the world this guy believes. We painfully made it through the script but didn't receive answers that were very clear. He kept wanting to talk about different matters. He kept bringing up obedience too and seemed to relate it salvation but he made it clear he didn't mean it was required just the result. 		2026-09-12 20:48:37.632+00	2026-09-12 20:48:38.196608+00	Downtown Flint
1789320752213	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Joe- pure energy window guy	2026-09-13	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	1	0	0	Admitted that if God appeared to him, he still would not believe or obey or follow God. Originally he lied and said that he was unconvinced one way or the other and pretended to be reasonable at the beginning . he quickly got angry and demanded that I keep it pushing		2026-09-13 17:32:32.213+00	2026-09-13 17:32:32.616998+00	Howell farmers market
1789320799677	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Dave dog walking	2026-09-13	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	2	0	0	Thought he was going to heaven because he’s pretty good overall and didn’t want to think that he deserved punishment for his sins and then he got a call and ran away		2026-09-13 17:33:19.677+00	2026-09-13 17:33:20.059311+00	Howell farmers market
1789225008613	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Sanchez	2026-09-12	{076d0450-9fed-4b09-9280-534348781e8f}	2	0	0	Friend of another guy we were talking to. He walked up and I asked him about heaven. He felixed around the law saying he didn't believe in that. I warned him that it doesn't matter if he believes a law exists or not, he will still receive the punishment for breaking it. 	\N	2026-09-12 14:56:48.613+00	2026-09-13 20:34:09.836+00	Downtown Flint
1789510509897	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Joseph and Anthony	2026-09-15	{e502b67a-7403-4c1a-add8-e775fa654876}	4	2	0	well these guys were trying to give people quotes on windows and they came across my work and so i was able to tell them about how my work is a Christian organization and get to the existence of God through that..Joseph was kind of trolling here and there and the other person-whose name i can't remember was an agnostic..i was able to get to The Gospel and we had to back track a bit through logical reasoning because the guy said he hears what i am getting at but he wasn't so sure it was true or something like that. the kids from the program got there and i had to break off the chat, but i was able to give them some tracts(God's existence, Jesus shows us and Afterlife-just in case) may God save them!	\N	2026-09-15 22:15:09.897+00	2026-09-16 00:22:15.524+00	work
1789573874355	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Kathy, Kim and Ron	2026-09-16	{076d0450-9fed-4b09-9280-534348781e8f}	7	3	1	Kim and Ron didn't talk. Kathy said someone would go to hell without asking God for forgiveness. She acknowledged someone wouldn't need to ask. 	\N	2026-09-16 15:51:14.355+00	2026-09-19 17:54:11.575+00	Ark Encounter
1789573528413	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Melanie	2026-09-16	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0		\N	2026-09-16 15:45:28.413+00	2026-09-19 17:54:15.552+00	Ark Encounter
1789780504065	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Josh	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	6	1	0	Eye patch - too smart for his own good		2026-09-19 01:15:04.065+00	2026-09-19 01:15:04.488554+00	
1789780732949	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Anthony	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	8	0	0	Believed the only way is Jesus. Praise God!		2026-09-19 01:18:52.949+00	2026-09-19 01:18:53.676941+00	
1789780752489	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Woman in two piece	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Didn’t believe she was guilty 		2026-09-19 01:19:12.489+00	2026-09-19 01:19:12.744146+00	
1789781260563	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Five guys guy	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Said he doesn’t want to believe and got on the train - said religion is just a coping mechanism - couldn’t back up his beliefs with evidence 		2026-09-19 01:27:40.563+00	2026-09-19 01:27:41.441276+00	Aurora metro
1789782027048	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Mike	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Believed in good works getting him to heaven but came to believe the true gospel		2026-09-19 01:40:27.048+00	2026-09-19 01:40:27.932906+00	Aurora metro 
1789573370713	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Fred and Kathy	2026-09-16	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0		\N	2026-09-16 15:42:50.713+00	2026-09-19 17:54:20.272+00	Ark Encounter
1789572986697	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jose	2026-09-15	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Abolitionist from California. Solid understanding of the Gospel 	\N	2026-09-16 15:36:26.697+00	2026-09-19 17:54:23.905+00	Ark Encounter
1790375485423	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Steve Allison 	2026-09-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	Solid believers. They attend CBC in Howell.		2026-09-25 22:31:25.423+00	2026-09-25 22:31:25.902519+00	Howell dtown Dog walk
1789782401827	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Patrick 	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Native American who came to believe the gospel! He said he didn’t want to leave his Indian culture but still believed! Amazing! God Bless Patrick! 		2026-09-19 01:46:41.827+00	2026-09-19 01:46:42.71176+00	Aurora Metro
1789782674720	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Indian	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Doesn’t think he’s sinned - train came. Hopefully he thinks about his sin now		2026-09-19 01:51:14.72+00	2026-09-19 01:51:15.16251+00	Aurora Metri
1789783511172	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Neck tattoo	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	3	0	0	Believed Hell is on earth - train came		2026-09-19 02:05:11.172+00	2026-09-19 02:05:12.255452+00	Aurora metro
1789784686375	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Eddie	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Came to believe the true gospel		2026-09-19 02:24:46.375+00	2026-09-19 02:24:47.223808+00	
1789784783818	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Naji and Kai 	2026-09-18	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	2	1	1 trusted other didn’t respond much 		2026-09-19 02:26:23.818+00	2026-09-19 02:26:24.34715+00	
1789674444942	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ron and Marsha	2026-09-17	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Short chat. All I asked was how sure he was and why. Both great answers. He was super appreciative of me asking and checking with people. Retired pastor and his wife. 	\N	2026-09-17 19:47:24.942+00	2026-09-19 17:54:06.991+00	Creation Museum 
1789855303654	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Corbyn	2026-09-19	{076d0450-9fed-4b09-9280-534348781e8f}	7	1	1	Young dude at the park. Was thinking Jesus plus works. Now trusting in Jesus alone. He seemed sad. Praying this news gives him joy. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1789855302052_y2s122c.jpg	2026-09-19 22:01:43.654+00	2026-09-19 22:01:44.147162+00	McGraft Park
1789872388611	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Ana, Journey, D'Niyah	2026-09-19	{e502b67a-7403-4c1a-add8-e775fa654876}	7	3	3	praise God i was able to chat with these 3 ladies who were trusting in their works, not 100% sure of heaven. all 3 professed faith and knew they would of gone to hell prior to the chat, praise God!		2026-09-20 02:46:28.611+00	2026-09-20 02:46:29.13748+00	Central Park
1789880828357	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Patrick	2026-09-20	{e502b67a-7403-4c1a-add8-e775fa654876}	6	1	0	Patrick, an ex JW was hanging out in the park, believed in heaven and hell but said he didn't get how Jesus is God and the Son of God but we were able to answer that briefly and get to the script and was mind blown about a few things and checking questions, said he had a lot of unlearning to do, i tried to encourage him to not use the need to unlearn to not try to look further into what we spoke about and to not use it as an excuse to not trust in Jesus. 2 kids randomly came in(wanting to pray for people-nkt solid on The Gospel, listened a bit and had to leave, handed out tracts)		2026-09-20 05:07:08.357+00	2026-09-20 05:07:08.998075+00	Central Park
1789881286172	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	woman on bench	2026-09-20	{e502b67a-7403-4c1a-add8-e775fa654876}	5	1	0	was pretty messed up on something, but was able to go through The Law and The Gospel and some checking questions, i think she got distracted around Jesus PLUS, but she was super mind blown going over what Jesus did. she said she went to church her whole life but no one ever told her this..may God save her!		2026-09-20 05:14:46.172+00	2026-09-20 05:14:46.762153+00	Central Park
1789880979528	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	guy on bench	2026-09-20	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	was able to go through The Law and i think deserving of hell and was able to give him a brief breakdown of The Gospel because his wife came and they had to leave. gave them both a tract and tried to encourage them to read through it. may God save them!	\N	2026-09-20 05:09:39.528+00	2026-09-20 05:10:27.712+00	Central Park
1789881417128	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	"Golden"	2026-09-20	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	believes a lot of untrue things, Ethiopian stuff, thinking jews are black, using his colour as a reason to make himself a victim and thinks he doesn't need Jesus..may God save him!		2026-09-20 05:16:57.128+00	2026-09-20 05:16:58.169769+00	Central Park
1789881569619	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Israel	2026-09-20	{e502b67a-7403-4c1a-add8-e775fa654876}	7	1	1	Israel was really trying to justify sin-specifically swearing, but God brought him to his senses about it when i asked if he would swear in front of or at Jesus and he was like "you got me there" then we went through The Law and was able to get to The Gospel and he listened through and through, came to profess faith and knew before the chat he wouldn't of been saved..praise God! may God now use him to live for Him because He died for him! praise God!		2026-09-20 05:19:29.619+00	2026-09-20 05:19:29.984481+00	Central Park
1792950430248	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Earl in Walmart 	2026-10-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Asked me about my eternity shirt. Sounds like he was trusting in faith and works together and I had to give a quick elevator pitch and track.		2026-10-25 17:47:10.248+00	2026-10-25 17:47:10.430106+00	Howell 
1792950474417	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	7 jw’s 	2026-10-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	7	0	Typical Jehovah’s Witnesses. Did not want to think it’s a gift.		2026-10-25 17:47:54.417+00	2026-10-25 17:47:54.779894+00	Downtown howell
1790987702599	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Riley 	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	Believed Aliens may have created us - bailed after I challenged beliefs		2026-10-03 00:35:02.599+00	2026-10-03 00:35:02.9975+00	
1788989217262	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Trampus	2026-09-09	{e502b67a-7403-4c1a-add8-e775fa654876}	7	1	1	such an interesting chat, was getting ready to head back to the house and came across Trampus, who thought he was a good person and that God would let him in because he has been great. but as we went through The Law, God used the Law to expose him and he admitted we should go to hell and thought works and submitting yourself to God would help us go to heaven, he came to understand how that wouldn't help and used some Christianeze answers, every question i asked, he paced around like a detective working a case in their mind and kinda went down random rabbit holes..the checking questions really helped bring him back and bring him to his senses about his sin..he came to profess faith and was able to see why we do good, not to earn heaven but because we are thankful for heaven, praise God!\n\n09/19\nsaw him again and double checked with him why he thinks he will go to heaven, still trusting in Jesus! praise God!	\N	2026-09-09 21:26:57.697312+00	2026-09-20 05:21:40.015+00	Central Park
1790374011485	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Caleb John 	2026-09-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	Faith and works to faith alone. Although John wasn’t totally convinced, and Caleb was. Caleb is a Mormon who was already thinking that it was wrong and he seems to be convinced of that now.		2026-09-25 22:06:51.485+00	2026-09-25 22:06:52.56231+00	Howell dtown Dog walk
1790438514397	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Mario 	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	1	0	0	First guy, no burgers given to him 		2026-09-26 16:01:54.398+00	2026-09-26 16:01:55.297623+00	Serve Tour / Toledo, OH
1790287347785	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	2 old witches, ones husband was a minister. 	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	Thought being good people was how to get to heaven 	\N	2026-09-24 22:02:27.785+00	2026-09-25 03:15:54.204+00	Witches Hunt/Howell
1790305892301	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Elijah and his friend	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	6	2	0	The one guy we've talked with before, the other guy seemed to be coming around to understanding the Gospel or maybe he was just communicating it poorly. 	\N	2026-09-25 03:11:32.301+00	2026-09-25 03:16:05.548+00	Witches Hunt/Howell
1790302311008	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Mike	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	Atheist 	\N	2026-09-25 02:11:51.008+00	2026-09-25 03:16:08.794+00	Witches Hunt/Howell
1790296403216	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Phil 	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Solid understanding of the Gospel, very charismatic. 	\N	2026-09-25 00:33:23.216+00	2026-09-25 03:16:11.788+00	Witches Hunt/Howell
1790288248834	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Savanna and Chloe 	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	7	2	2	Came to understand the Gospel, great chat. 	\N	2026-09-24 22:17:28.834+00	2026-09-25 03:17:12.253+00	Witches Hunt/Howell
1790293038215	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Austin, Will, Dylan, and other dude	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	7	4	2	Two original dudes understood and professed the next two friends that showed out didn't go as well. One seemed to understand but wasn't really interested and left. The other one didn't want God to exist because he wanted to live his own way. 	\N	2026-09-24 23:37:18.215+00	2026-09-25 03:18:14.656+00	Witches Hunt/Howell
1790305968364	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Blake (Abolitionist)	2026-09-24	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Seemed to have a solid understanding of the Gospel. From same church as Elijah	\N	2026-09-25 03:12:48.364+00	2026-09-25 03:18:34.317+00	Witches Hunt/Howell
1790367411396	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Roman	2026-09-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Believed in Jesus, but wasn’t trusting in him. Saw the difference and seemed to believe, but had to go because his parents arrived. High school kid. Maybe 16		2026-09-25 20:16:51.396+00	2026-09-25 20:16:51.760584+00	Howell dog walk 
1790369394779	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Lili hs girl	2026-09-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	She refused to accept that we deserve punishment for the wrong we’ve done. X Muslim and claims to be a Christian now. Gave her the elevator pitch and she didn’t want to believe she wants to hold onto her own feelings and beliefs instead.		2026-09-25 20:49:54.779+00	2026-09-25 20:49:55.817088+00	Howell dtown Dog walk
1790371172089	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Rowan	2026-09-25	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	Good chat. Receptive guy. Coincidentally he already had plans to get baptized, but without faith and now he has faith!		2026-09-25 21:19:32.089+00	2026-09-25 21:19:32.329116+00	Howell dtown Dog walk
1790440238781	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Aunia and Javier	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,efc67408-bc8d-4c06-8c4e-c81a55203ed2,Hannah}	7	2	1			2026-09-26 16:30:38.781+00	2026-09-26 16:30:39.738411+00	Serve Tour / Toledo, OH
1790441376072	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	David	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,Hannah}	7	1	1			2026-09-26 16:49:36.072+00	2026-09-26 16:49:36.937912+00	Serve Tour / Toledo, OH
1790446300008	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Andre	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1			2026-09-26 18:11:40.008+00	2026-09-26 18:11:40.413759+00	Serve Tour / Toledo, OH
1790447378748	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Carlina and James 	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	6	1	0	Woman was cutting her daughters hair when we walked up. She seemed to understand the message but wasn't sure still. 	\N	2026-09-26 18:29:38.748+00	2026-09-27 12:59:32.978+00	Serve Tour / Toledo, OH
1790523215158	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Collin	2026-09-26	{f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	A nice dude open to the gospel. He was originally trusting that he is going to heaven because he grew up Christian and did good things. Seemed to understand and profess faith. 	\N	2026-09-27 15:33:35.158+00	2026-09-27 19:42:51.749+00	Serve Tour / Toledo, OH
1791647772840	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Guy campaigning for Abdul 	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	1	0	0	He didn't believe God exists and claimed the universe was eternal. We asked him why he believed that, he didn't know. We said we have evidence that it began. And all of the sudden he didn't want to talk. 	\N	2026-10-10 15:56:12.84+00	2026-10-10 16:10:43.113+00	Downtown Flint
1791647337176	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	George and Ru	2026-10-10	{f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0	She didn’t want to think God would judge people. 	\N	2026-10-10 15:48:57.176+00	2026-10-10 18:23:53.894+00	Downtown Flint 
1790525085455	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Mason	2026-09-26	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Young man who didn’t think there was a God/afterlife. He saw the logic of the building/builder analogy but wasn’t willing to accept an afterlife. Spoke really quietly, he seemed like he could’ve been high. 		2026-09-27 16:04:45.455+00	2026-09-27 16:04:45.996866+00	Serve Tour / Toledo, OH
1790527161221	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Jean	2026-09-27	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	She thought she deserved heaven. She got very offended at the law and was going to walk away, so I gave her the elevator pitch. She said she agreed, but it sounded like she was absolutely trusting in her works her goodness her obedience.		2026-09-27 16:39:21.221+00	2026-09-27 16:39:21.417913+00	Anchor church new person 
1790514719343	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Chuck	2026-09-26	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2,Hannah}	4	1	0	Believed reincarnation but saw the logic of God caring about how we live and why that demands heaven and hell. We shared Good News	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1790514731803_a8v4mep.jpg	2026-09-27 13:11:59.343+00	2026-09-27 19:41:52.759+00	Serve Tour / Toledo, OH
1790988687515	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Kavon	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Believed in good deeds and Jesus getting him to heaven but came to believe the true gospel		2026-10-03 00:51:27.515+00	2026-10-03 00:51:28.381588+00	
1790989286562	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Freddy and RJ	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	2	2	Freddy and RJ believed good deeds get you to heaven but came to believe the true gospel		2026-10-03 01:01:26.562+00	2026-10-03 01:01:27.399082+00	
1790991419274	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Cameron	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	6	1	0	Agnostic that seemed to hate Jesus but at the end of 45 min conversation he said he would trust Jesus but was spitting out weird doctrine that isn’t in the Bible		2026-10-03 01:36:59.274+00	2026-10-03 01:36:59.983207+00	
1790992849147	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Black guy in hoodie	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	3	0	0	Believed he gets to go to heaven because he’s the seed of Abraham - couldn’t explain why. Didn’t know why we were saved, called me confused - didn’t accept a tract		2026-10-03 02:00:49.147+00	2026-10-03 02:00:50.212099+00	
1790994832318	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Greg	2026-10-02	{bbcff4ff-63be-4133-953c-15b9844f2b84}	3	0	0	Believed in 10 commandments getting him to heaven - got angry and said I was judging him -told me to leave, left, he found me again and we apologized and he got a tract 		2026-10-03 02:33:52.318+00	2026-10-03 02:33:52.880427+00	
1791157935277	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	Owen	2026-10-01	{e502b67a-7403-4c1a-add8-e775fa654876}	7	1	1	came to the banquet with his family that were appearantly evangelists BUT he was not solid on The Gospel or sure that he would be going to heaven but came to see he would of ended up in hell before the chat and came to profess faith! praise God! hopefully he will check with his family The Gospel, was able to give his dad a tract, may his dad be encouraged to reach out for evangelism!		2026-10-04 23:52:15.277+00	2026-10-04 23:52:15.59718+00	New Day Banquet 2026
1791404528496	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Doug on e trike	2026-10-07	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	4	1	0	Atheist. Somewhat reasonable, but appeals to incredulity. Shared the gospel.		2026-10-07 20:22:08.496+00	2026-10-07 20:22:09.222417+00	Milford park 
1791486775192	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Jean	2026-10-08	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	1	1	She grew up Catholic and thought that going to heaven was based on our doing. She is not denominational now, but still was trusting in her actions, but I think she was trusting in Jesus alone afterwards. May sign up for training.		2026-10-08 19:12:55.192+00	2026-10-08 19:12:55.593467+00	House sitter at my CLIENT Mike’s condo
1791594650498	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Woman sitting at bus station 	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Raised Catholic didn’t even believe there was God		2026-10-10 01:10:50.498+00	2026-10-10 01:10:51.088327+00	
1791596194301	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Matthew 	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Believed in good works to save him but came to believe the true gospel 		2026-10-10 01:36:34.301+00	2026-10-10 01:36:35.475097+00	
1791596716335	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	2 guys next wind thing 	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Didn’t want to talk but heard the gospel 		2026-10-10 01:45:16.335+00	2026-10-10 01:45:17.24498+00	
1791597444715	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Diajonay	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	5	1	0	She heard the gospel was given tract - conversation was interrupted 		2026-10-10 01:57:24.715+00	2026-10-10 01:57:25.656377+00	
1791597754157	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Girl and guy	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Heard God’s law and girl felixed didn’t want forgiveness 		2026-10-10 02:02:34.157+00	2026-10-10 02:02:34.857829+00	
1791599365899	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	MJ and Jeremiah 	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	2	1	Mj professed 		2026-10-10 02:29:25.899+00	2026-10-10 02:29:26.769327+00	
abc75094	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bus stop guy 1	2026-04-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	5	1	0	He claimed to be a Christian but seemed to be trusting in works. He got offended and felt like we were questioning his salvation	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
653b209e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Levi	2026-03-28	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Believed he has been reincarnated many times, all times named Levi. He refused the gospel message	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
45d11136	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Amber and David	2026-05-10	{076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	Short convo, David said he was 100% sure so I addressed Amber who said she wasn't saved yet. I gave a quick gospel presentation and encouraged her to believe. Not sure if David fully understands.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	Church
1791600713567	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Ford	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	He heard the gospel, affirmed it, wasn’t able to give a professions, but based on answers we think he would 		2026-10-10 02:51:53.567+00	2026-10-10 02:51:54.558397+00	
1791601663922	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Will	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	6	1	0	Heard the gospel and will think about it 		2026-10-10 03:07:43.922+00	2026-10-10 03:07:44.823154+00	
1791602986231	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Anjalee 	2026-10-09	{bbcff4ff-63be-4133-953c-15b9844f2b84}	6	1	0	Mormon who was going through a hard time heard the gospel and that Mormonism is false and to trust Jesus 100 pct		2026-10-10 03:29:46.231+00	2026-10-10 03:29:46.726157+00	
1791644833027	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Angry guy at church 	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0			2026-10-10 15:07:13.027+00	2026-10-10 15:07:13.594934+00	Downtown Flint
1791644903259	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lady at breast cancer thing	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0	Professing Christian, refused to acknowledged she deserved hell 		2026-10-10 15:08:23.259+00	2026-10-10 15:08:23.406911+00	Downtown Flint
1791646754187	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Shawn	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Seemed to understand but was distracted 		2026-10-10 15:39:14.187+00	2026-10-10 15:39:14.913052+00	Downtown Flint
1791644845632	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Gay dude	2026-10-10	{076d0450-9fed-4b09-9280-534348781e8f}	2	0	0	Didn't want to think rationally. He'd rather hold to his contradictory beliefs about God and finally felixed when he asked about homosexuality 	\N	2026-10-10 15:07:25.632+00	2026-10-17 19:51:24.604+00	Downtown Flint
1791644875174	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tattoo guy	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0	He had to leave but seemed like he was open	\N	2026-10-10 15:07:55.174+00	2026-10-17 19:51:39.478+00	Downtown Flint
1791645224976	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Alien/creator dude	2026-10-10	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	2	0	0		https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1794281056752_i9ilbbs.jpg	2026-10-10 15:13:44.976+00	2026-11-10 03:24:17.252+00	Downtown Flint
1791657883478	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Wes, Mark, Kim	2026-10-10	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	Kim wasn't able to articulate it very well when I was asking questions but when I answered them myself she seemed to agree. Mark and Wes seemed to understand. 	\N	2026-10-10 18:44:43.478+00	2026-10-10 19:16:22.753+00	Covenant Hills Campground
1791663039256	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jason and his family 	2026-10-10	{076d0450-9fed-4b09-9280-534348781e8f,5f4fd90c-8048-4c50-9794-f17cec2fccb8}	7	3	1	Was talking to his family first, they fizzled out but heard the Gospel. One seemed to be very interested but just didn't know the right answers. He told me he would be scared to leave this earth unbaptized so it sounded like he was trusting at least a little in him being baptized. He seemed to change his mind but just didn't acknowledge it. I think he came to understand though. 	\N	2026-10-10 20:10:39.256+00	2026-10-10 20:15:59.9+00	Covenant Hills Campground
1791730915505	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Noah and Olivia	2026-10-11	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	8	0	0	They appealed to Christ alone and both answered they were 100% sure of heaven. 		2026-10-11 15:01:55.505+00	2026-10-11 15:01:56.15813+00	Eastgate Baptist Church 
1792184816501	metro_ministry	65274006-bd5a-4ab2-a3e9-79e649a484a4	Henry (security guard)	2026-10-16	{65274006-bd5a-4ab2-a3e9-79e649a484a4}	7	1	1	Spoke for 30 mins. Idk how the steps are categorized on here, but Henry had a works based mentality, but after realizing how broken and sinners we are, came to the understanding that is it Jesus who paid the price for him. Spend quite some time emphasizing it’s Jesus who we need to trust in. A lot of examples of Jesus paving the way for us. He has a Christian background, wants to get back into the word and a body of believers. I asked him again towards the end and he stumbled a bit on his words but got it - that Jesus alone paid his entry. Keeping him in prayer  		2026-10-16 21:06:56.501+00	2026-10-16 21:06:57.256611+00	4600 East West Highway
1792268774267	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Carl with dogs 	2026-10-17	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	He wasn't really interested. Thought I had a blind faith. I explained to him how it's reasonable. Gave him a tract. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1792268838385_kzlubo9.jpg	2026-10-17 20:26:14.267+00	2026-10-17 20:27:19.599+00	Park (Whitehall) 
1796213418055	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	2 girls	2026-11-24	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	teamed up with Julia, the girls just wanted to put off and away God, that if we wanted to believe in God that we can do and believe what we want, but God shouldn't be forced on people..got a couple other people that day saying that, but they were open to talk a bit further despite them disagreeing..they had no good reason to reject God, it was clear they wanted to live and enjoy life the way they thought was best..may God save them!	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/pennsylvania/1796213415813_qqodkgi.jpg	2026-12-02 12:10:18.055+00	2026-12-02 12:10:18.649294+00	Schoolies
TVGo5z77WcxK3iMDkKwJya	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Courtney	2026-03-28	{f53a01aa-ef97-4713-811f-6526c8108e64,076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	Refused to acknowledge that he was a sinner deserving of hell	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
44e1b49e	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Tyrone	2026-03-28	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	0	1	Content creator who goes to church. He professed to trust in Christ. Didn't ask all checking questions	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
f1989763	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Gary	2026-03-28	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	0	1	Homeless man who has had done crime and been in jail. He thought turning his life around would make him right with God. Shared good news, he was so thankful to God he was crying	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
2Uo22eOcH7H2c3fr6t3f9R	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jalen and Anna	2026-04-18	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,f53a01aa-ef97-4713-811f-6526c8108e64,076d0450-9fed-4b09-9280-534348781e8f}	7	0	2	Young kid and woman. They were both professing by the end. Not sure if woman was professing or not.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
d40aeb01	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Kingston	2026-04-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	8	0	0	It was hard to determine but it seemed like he trusted in Jesus alone beforehand.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
f0456269	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Khalifa	2026-04-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	4	0	0	Muslim, refused to trust in Jesus alone. Would rather trust in his own obedience	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
94c50441	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Farmers market guy	2026-04-18	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	2	0	0	Claimed to be a Christian but didn't want to talk	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
25473c7f	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Ewheezy	2026-04-18	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	0	1	Claimed to be Christian before, was trusting in his works. Now professing Jesus alone.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
1c55d376	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Brian	2026-04-18	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Christian upbringing but didn’t know the gospel. Seemed to understand he deserved hell and seemed to grasp the gospel. Stopped short of professing faith.	NULL	2026-09-02 20:48:18.230718+00	2026-09-02 21:11:12.75+00	\N
1792343905333	mid_michigan	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Claire and Sarah 	2026-10-18	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945}	7	2	2	They didn’t fully understand the way to heaven, but it seems like they are due now and they were really thankful. 		2026-10-18 17:18:25.333+00	2026-10-18 17:18:25.526322+00	Downtown howell
1792880271590	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Iniqua and DW	2026-10-24	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	8	0	0	2 girls seemed to understand Gospel. At best they now understand the good news, at worst we helped clarify some thing so they can be clearer in the future. 	\N	2026-10-24 22:17:51.59+00	2026-10-25 00:22:55.119+00	Trunk or Treat 2026
1792879750233	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Amelio and Taylor	2026-10-24	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	6	2	0	Young married couple with daughter. They were super kind but weren't fully convinced. Joey made Amelio really think about why he cares so deeply about his family. Only a worldview with a God that cares about how we live would account for that drive to provide for his family. 	\N	2026-10-24 22:09:10.233+00	2026-10-25 00:23:58.366+00	Trunk or Treat 2026
1792889194361	metro_ministry	65274006-bd5a-4ab2-a3e9-79e649a484a4	Joe - Flight to San Diego	2026-10-17	{65274006-bd5a-4ab2-a3e9-79e649a484a4}	6	1	0	Sat next to Joe from Baltimore, grew up in church but fell away. Being a “good person” was his way to heaven, helped clear that up by presenting the gospel and why Jesus died for us. Reiterated this a few times until\nHe understood it, went through different analogies, he acknowledged he was in a process of sanctification 		2026-10-25 00:46:34.361+00	2026-10-25 00:46:34.869657+00	
1792951169594	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Faith	2026-10-25	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	The gal putting our order together said she was a Christian but said we have to follow Jesus to the best of our ability to get to heaven. I think she, ironically, had faith in herself rather than Christ. Hit her with the elevated pitch since other customers were waiting. 		2026-10-25 17:59:29.594+00	2026-10-25 17:59:30.132874+00	Burton Subway
1793458471166	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Alonzo 	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	6	1	0			2026-10-31 14:54:31.166+00	2026-10-31 14:54:32.586814+00	Downtown Flint
1793458552190	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Solomon	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	7	1	1	Interested, seemed to understand and profess. He mentioned he was attending an apostolic church 		2026-10-31 14:55:52.19+00	2026-10-31 14:55:52.666501+00	Downtown Flint
1793461762117	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Morris 	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	7	1	1			2026-10-31 15:49:22.117+00	2026-10-31 15:49:22.679251+00	Downtown Flint
1793467939964	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Zoe	2026-10-31	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Campaigning for Abdul - just thought the gospel wasn’t reasonable to her		2026-10-31 17:32:19.964+00	2026-10-31 17:32:21.456918+00	Downtown Flint
1793461681357	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lisa	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	6	1	0	Professing Christian, said believing Jesus was the way but kept pointing to her works and her love for people. She was very angry at us pointing out sin in other people although we acknowledged it in ourselves too. 	\N	2026-10-31 15:48:01.357+00	2026-10-31 17:38:20.811+00	Downtown Flint
1793468315880	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	JW Elliot	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	1	0		\N	2026-10-31 17:38:35.88+00	2026-10-31 18:43:03.176+00	Downtown Flint
1793545026146	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Catholic dude 	2026-10-31	{31dcafbd-78d2-40d8-8c4e-0dbf09a5f945,076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	Catholic guy that got mad when I believed what he told me. He mentioned that we must follow God's commands to get to heaven. When I got to gospel he said he believed that so I reminded him of what he told me initially. 	\N	2026-11-01 14:57:06.146+00	2026-11-01 14:57:27.202+00	Downtown Flint
1793576714342	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Caleb, Caleb, and Josh	2026-11-01	{f53a01aa-ef97-4713-811f-6526c8108e64}	8	0	0	Asked them some checking questions - they seemed to be trusting in Christ alone. Praise the Lord! 		2026-11-01 23:45:14.342+00	2026-11-01 23:45:14.922061+00	Eastgate Baptist Church
1793581906980	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Elizabeth?	2026-11-01	{076d0450-9fed-4b09-9280-534348781e8f}	8	0	0	She pointed to Jesus alone but was only 90% sure. She seemed to be having some doubts. If she didn't understand the Gospel before, she heard it now. 	\N	2026-11-02 01:11:46.98+00	2026-11-02 01:12:51.97+00	Eastgate Baptist Church
1793757255545	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jeff from work 	2026-11-03	{076d0450-9fed-4b09-9280-534348781e8f}	4	1	0	He was agnostic, didn't want to acknowledge agod exists 		2026-11-04 01:54:15.545+00	2026-11-04 01:54:16.29326+00	In car 
1794097861642	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Social anxiety guy 	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	1	0	0	Didn’t want to admit there was a creator 		2026-11-08 00:31:01.642+00	2026-11-08 00:31:02.136215+00	
1794098905652	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Screaming guy	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	2	0	0	Didn’t believe he deserved Hell		2026-11-08 00:48:25.652+00	2026-11-08 00:48:26.697565+00	
1794102422152	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Fentanyl guy 	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Didnt believe Jesus is God		2026-11-08 01:47:02.152+00	2026-11-08 01:47:02.333157+00	
1794104168423	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Devin	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Heard the gospel and said he would believe that Jesus took the punishment but when asked why God would let him into heaven he pointed at himself - bus came. He was given a tract		2026-11-08 02:16:08.423+00	2026-11-08 02:16:09.653595+00	
1794104203519	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Woman with glasses on bus bench 	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	4	1	0	Didn’t want Jesus’ free gift 		2026-11-08 02:16:43.519+00	2026-11-08 02:16:43.895211+00	
1794105262995	colorado	bbcff4ff-63be-4133-953c-15b9844f2b84	Joakim	2026-11-07	{bbcff4ff-63be-4133-953c-15b9844f2b84}	7	1	1	Believed in good works, but came to believe the true gospel.		2026-11-08 02:34:22.995+00	2026-11-08 02:34:24.062418+00	
1794457052157	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	2 women	2026-11-11	{e502b67a-7403-4c1a-add8-e775fa654876}	1	0	0	2 women may of been in a romantic relationship, gave rhen bith tracts while i spoke with one the other read it(Jesus shows us) and the woman handed it back and said she disagrees with it that she thinks God is love and i said He is, but He is also just, the other woman gave hers back and they left..may God save them!		2026-11-12 04:17:32.157+00	2026-11-12 04:17:32.676267+00	Dallas airport
1794551222750	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	woman at bus stop	2026-11-13	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	thinks that good deeds and changing our ways can get rid of the bad she has done, bus came and she was eager to get away..was able to tell her what Jesus offered to do for her and she bailed..may God keep this conversation on her mind and bring her to salvation!		2026-11-13 06:27:02.75+00	2026-11-13 06:27:03.076677+00	birkdale bus stop
1793468163498	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Rodney	2026-10-31	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	1	0	Jehovah's witness dude. He was super humble, seemed to revere God's word. I challenged him on the Gospel message, through faith alone. I also challenged him on Jesus being Yahweh.\n\nI warned him of the judgment to come if he continues to hold onto what he believes. 	\N	2026-10-31 17:36:03.498+00	2026-11-15 15:57:20.569+00	Downtown Flint
1795057224323	group_5sojjpavz5lpo2xzbkst	ce7a6a18-4876-4a99-b471-a9e350debf80	Guy at airport 	2026-11-16	{ce7a6a18-4876-4a99-b471-a9e350debf80}	5	1	0	Heard the gospel but didn't want to believe.	\N	2026-11-19 03:00:24.323+00	2026-11-19 03:00:43.106+00	Sky Harbor airport
1795283861064	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Bassam, Amir, Amani / Kettering Students	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	3	0	Muslims. Super kind and were willing to listen but ultimately they undermined their own authority by saying we can't really know what God wants for us. I encourage them to read Gospel of John because their Quran commands it. 	\N	2026-11-21 17:57:41.065+00	2026-11-22 15:03:10.234+00	Downtown Flint
1795288721642	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Street preachers 	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	2	0	They believe a false gospel. They believe future sins can send a believer to hell. We pleaded with them but they were prideful and held fast to their works. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1795288720828_ugoy2b4.jpg	2026-11-21 19:18:41.642+00	2026-11-21 19:18:41.866119+00	Downtown Flint
1795288817717	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Chris and other dude (firefighters) 	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	4	2	0	One guy wasn't paying much attention, the other guy was opposed to it being by grace alone, insisted that it be by obedience as well. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1795288832373_y9z100i.jpg	2026-11-21 19:20:17.717+00	2026-11-21 19:20:32.758+00	Downtown Flint
1795288935469	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Raymondo	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	4	2	0	He was a talker. It was hard to get a word in. We encouraged him to trust in Jesus alone. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1795288934646_38w2203.jpg	2026-11-21 19:22:15.469+00	2026-11-21 19:22:15.692777+00	Downtown Flint
1795283874381	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Casey and Tina 	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	7	2	1	Casey initially gave a good answer, Jesus and 100% sure but then he said God isn't a judge when asked what he deserves. We cleared that up that we deserve hell which is why we need Jesus. He definitely seemed to change his mind and believe what we said. 	\N	2026-11-21 17:57:54.381+00	2026-11-21 19:23:33.339+00	Downtown Flint
1795279980825	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Lorenzo 	2026-11-21	{076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64,efc67408-bc8d-4c06-8c4e-c81a55203ed2}	2	0	0	Lorenzo was unwilling to admit he has sin. He multiple times told us he was perfect and sinless despite admitting to fornication. 	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/mid_michigan/1795279990524_5a5rpkw.jpg	2026-11-21 16:53:00.825+00	2026-11-22 02:51:07.736+00	Downtown Flint
1796212846752	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	"porn saved my life"	2026-11-23	{e502b67a-7403-4c1a-add8-e775fa654876}	4	2	0	2 girls, physical reconnect, the girl to the right(lookers right/blue shirt) was wearing a shirt that said "porn saved my life" i spoke to her with Sammy(from Jamie's church) the day before and she sung her way out of the chat with her friends...that day i saw her again, the 2nd day of schoolies, she came back and stopped to chat further and was thankful to converse again, and more open to chat. i gave her my gentle opinion on the hurt and shame i felt on behalf of her wearing the shirt-especially since people are sold and traded into the business, without trying to rub her nose in it, as creepy guys came up past her and was like "nice shirt" and i think God used this conversation to give her a lot to think about..i pray God would direct her and her friend to truth and show her the great need she has for a Saviour! i got to share The Gospel with her, bit she said something along the lines like she would think about it, i pray she does!	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/chat_photos/pennsylvania/1796212844687_5xg0g0j.jpg	2026-12-02 12:00:46.752+00	2026-12-02 12:00:47.057788+00	Schoolies
1796213561909	pennsylvania	e502b67a-7403-4c1a-add8-e775fa654876	guymandoodbroaghe	2026-12-01	{e502b67a-7403-4c1a-add8-e775fa654876}	3	0	0	Was able to go through the existence of God either him as i was sitting on the bus and was appreciative of the chat, BUT..i had to get off..he seemed thankful for the chat and i gave him an afterlife tract, may God save him!		2026-12-02 12:12:41.909+00	2026-12-02 12:12:42.016941+00	Birkdale busride
1796511923416	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Stephanie and Mike	2026-12-05	{076d0450-9fed-4b09-9280-534348781e8f,8a8d9608-7063-4900-aed8-86620b0e7862}	5	2	0	Not sure if they wanted to change their minds. Not convinced of evidence of Jesus 		2026-12-05 23:05:23.416+00	2026-12-05 23:05:24.183306+00	Christmas Tree Lighting at Burton Water Tower
1796522252828	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Jacob	2026-12-05	{8a8d9608-7063-4900-aed8-86620b0e7862,076d0450-9fed-4b09-9280-534348781e8f,f53a01aa-ef97-4713-811f-6526c8108e64}	6	1	0	Great conversation. He was almost convinced but said that he had a lot of baggage from what he learned growing up. He wasn't quite ready to change his mind. Apostolic pentecostal upbringing. He said they taught a works based message. 	\N	2026-12-06 01:57:32.828+00	2026-12-06 15:58:48.955+00	Christmas Tree Lighting at Burton Water Tower
1796522204030	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Guy and his daughter	2026-12-05	{8a8d9608-7063-4900-aed8-86620b0e7862,076d0450-9fed-4b09-9280-534348781e8f}	4	2	0	The guy seemed to understand the message but didn't seem like he wanted to talk. His daughter did not. I got the the when she should start trusting in Jesus until we got interrupted by the tree lighting happening.	\N	2026-12-06 01:56:44.03+00	2026-12-06 15:59:43.188+00	Christmas Tree Lighting at Burton Water Tower
1796523439071	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Haley 	2026-12-05	{f53a01aa-ef97-4713-811f-6526c8108e64}	4	1	0	Lady waiting in line with her kids. She seemed shy but open to chatting. I had to end the conversation when we got inside the fire station because it looked like she was trying to get her kids some refreshments. Based on her answers she initially thought being a good person would get her to heaven but she heard the gospel and I encouraged her to trust alone in Jesus’s sacrifice. 	\N	2026-12-06 02:17:19.071+00	2026-12-07 19:17:10.504+00	Christmas Tree Lighting at Burton Water Tower
1796523503338	mid_michigan	f53a01aa-ef97-4713-811f-6526c8108e64	Jason	2026-12-05	{f53a01aa-ef97-4713-811f-6526c8108e64}	5	1	0	Thought future obedience was required to get to heaven though he agreed that Christ’s sacrifice included future sins. He would say something like “If I did some terrible sin, then I’d get in an accident later.” Sort of like some Christianized version of karmic justice. I really don’t think he was understanding that Jesus paid for future sins also even though it seemed like he agreed with that initially. He also dropped an abundance of F-bombs during the chat which was unfortunate. 	\N	2026-12-06 02:18:23.338+00	2026-12-07 19:19:55.418+00	Christmas Tree Lighting at Burton Water Tower
\.


--
-- Data for Name: chat_reactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.chat_reactions (chat_id, user_id, emoji, created_at) FROM stdin;
1796523503338	076d0450-9fed-4b09-9280-534348781e8f	Heart	2026-12-06 14:52:28.668274+00
1796523439071	076d0450-9fed-4b09-9280-534348781e8f	Heart	2026-12-06 14:52:31.127902+00
1795288721642	076d0450-9fed-4b09-9280-534348781e8f	Prayer	2026-12-07 18:07:54.41762+00
1796522252828	f53a01aa-ef97-4713-811f-6526c8108e64	Heart	2026-12-07 19:20:09.60974+00
1796679929734	f53a01aa-ef97-4713-811f-6526c8108e64	Fire	2026-12-08 17:27:58.993836+00
\.


--
-- Data for Name: event_rsvps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_rsvps (id, event_id, user_id, response, created_at) FROM stdin;
rsvp_1795709199618_dir_1788228068642	1795709199618	076d0450-9fed-4b09-9280-534348781e8f	going	2026-11-26 17:38:52.792895+00
rsvp_1795709080031_dir_1788228068642	1795709080031	076d0450-9fed-4b09-9280-534348781e8f	going	2026-11-26 17:38:50.579698+00
rsvp_1794956507862_dir_1788228068642	1794956507862	076d0450-9fed-4b09-9280-534348781e8f	going	2026-11-17 23:01:50.657072+00
rsvp_1794525537748_dir_1788228068642	1794525537748	076d0450-9fed-4b09-9280-534348781e8f	going	2026-11-12 23:18:58.369523+00
rsvp_1792958223965_dir_1788228068642	1792958223965	076d0450-9fed-4b09-9280-534348781e8f	going	2026-10-25 19:57:15.803633+00
rsvp_1792958177129_dir_1788228068642	1792958177129	076d0450-9fed-4b09-9280-534348781e8f	going	2026-10-25 19:57:14.318766+00
rsvp_1791157820684_dir_1788228068642	1791157820684	076d0450-9fed-4b09-9280-534348781e8f	going	2026-10-04 23:50:23.328507+00
rsvp_1790028627064_dir_1788228068642	1790028627064	076d0450-9fed-4b09-9280-534348781e8f	going	2026-09-21 22:10:30.863112+00
rsvp_1789521064658_dir_1788228068642	1789521064658	076d0450-9fed-4b09-9280-534348781e8f	going	2026-09-16 01:11:07.594804+00
rsvp_1788738833702_dir_1788228068642	1788738833702	076d0450-9fed-4b09-9280-534348781e8f	going	2026-09-07 00:41:15.171237+00
rsvp_1788384728285_dir_1788228068642	1788384728285	076d0450-9fed-4b09-9280-534348781e8f	going	2026-09-02 21:32:11.078193+00
rsvp_1795709199618_user_1788706270742	1795709199618	f53a01aa-ef97-4713-811f-6526c8108e64	going	2026-11-26 16:06:45.377687+00
rsvp_1795709080031_user_1788706270742	1795709080031	f53a01aa-ef97-4713-811f-6526c8108e64	going	2026-11-26 16:06:43.294305+00
rsvp_1792958177129_user_1788706270742	1792958177129	f53a01aa-ef97-4713-811f-6526c8108e64	going	2026-10-30 15:52:25.538542+00
rsvp_1788738833702_user_1788706270742	1788738833702	f53a01aa-ef97-4713-811f-6526c8108e64	going	2026-09-06 23:53:59.826428+00
rsvp_1795709080031_user_1788616053068	1795709080031	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	going	2026-12-01 01:20:07.508418+00
rsvp_1795709199618_user_1788616053068	1795709199618	31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	not_going	2026-12-01 01:20:19.449152+00
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.events (id, group_id, title, event_datetime, status, description, created_at, updated_at, location, event_timezone) FROM stdin;
1788384728285	mid_michigan	Downtown Flint	2026-09-02 21:31:00+00	Confirmed	<Add code to remove events that have passed and add those events to a past event dropdown>	2026-09-02 21:32:08.427244+00	2026-09-05 15:56:40.303+00	"Downtown Flint"	UTC
1788738833702	mid_michigan	Downtown Flint	2026-09-12 09:00:00+00	Confirmed		2026-09-06 23:53:54.162304+00	2026-09-12 04:33:26.727+00	"Downtown Flint"	UTC
1789521064658	mid_michigan	Serve Tour / Toledo, OH	2026-09-26 12:30:00+00	Confirmed		2026-09-16 01:11:05.141329+00	2026-09-16 01:11:05.141329+00	"Serve Tour / Toledo, OH"	America/Detroit
1790028627064	mid_michigan	Witches Hunt/Howell	2026-09-24 20:00:00+00	Confirmed		2026-09-21 22:10:27.571912+00	2026-09-25 03:14:01.333+00	"Witches Hunt/Howell"	America/Detroit
1790367355418	mid_michigan	Howell dtown Dog walk	2026-09-25 20:15:00+00	Confirmed		2026-09-25 20:15:55.601638+00	2026-09-25 20:15:55.601638+00	"Howell dtown Dog walk"	America/Detroit
1791157820684	mid_michigan	Downtown Flint	2026-10-10 14:00:00+00	Confirmed		2026-10-04 23:50:21.52463+00	2026-10-04 23:50:21.52463+00	"Downtown Flint"	America/Detroit
1792958177129	mid_michigan	Downtown Flint	2026-10-31 14:00:00+00	Confirmed		2026-10-25 19:56:17.755748+00	2026-10-25 19:56:17.755748+00	"Downtown Flint"	America/Detroit
1792958223965	mid_michigan	Halloween in Howell	2026-10-31 22:00:00+00	Confirmed		2026-10-25 19:57:04.391585+00	2026-10-25 19:57:04.391585+00	"Halloween in Howell"	America/Detroit
1794525537748	mid_michigan	Downtown Flint	2026-11-13 14:00:00+00	Confirmed		2026-11-12 23:18:56.72827+00	2026-11-12 23:18:56.72827+00	"Downtown Flint"	America/Detroit
1794956507862	mid_michigan	Downtown Flint	2026-11-21 16:00:00+00	Confirmed	By farmers market 	2026-11-17 23:01:48.334492+00	2026-11-20 21:40:31.452+00	"Downtown Flint"	America/Detroit
1795709080031	mid_michigan	Christmas Tree Lighting at Burton Water Tower	2026-12-05 22:30:00+00	Confirmed		2026-11-26 16:04:40.410865+00	2026-12-01 00:10:44.734+00	"42.97473, -83.67143"	America/Detroit
1795709199618	mid_michigan	Downtown Flint	2026-12-19 16:00:00+00	Confirmed		2026-11-26 16:06:39.921655+00	2026-12-01 00:17:41.747+00	"43.016465123857785, -83.68689148983947"	America/Detroit
\.


--
-- Data for Name: groups; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.groups (id, name, created_at, timezone, country) FROM stdin;
group_5sojjpavz5lpo2xzbkst	Arizona	2026-10-19 01:29:07.16857+00	America/Phoenix	USA
colorado	Colorado	2026-09-06 03:05:52.081737+00	America/Denver	USA
group_nhfe4z6zjt4qnckhuz5d	Florida	2026-10-04 23:55:25.40868+00	America/New_York	USA
group_lz5ej9j9tamg066buegq	Go Serve Your King	2026-10-04 23:52:46.951415+00	Pacific/Auckland	New Zealand
group_4cdzl5x32a4rzea6jeff	Gold Coast	2026-10-21 04:50:33.955745+00	Australia/Brisbane	Australia
metro_ministry	Maryland	2026-09-02 21:25:20.79118+00	America/New_York	USA
group_l0k17v26qf071ptygdel	South Africa	2026-10-21 04:52:55.137134+00	Africa/Johannesburg	South Africa
pennsylvania	THE Pennsylvanians	2026-09-07 03:22:23.414172+00	America/New_York	USA
group_9pgwxuwepk1om9vv5kad	Ontario	2026-10-22 22:43:05.189324+00	America/Toronto	Canada
group_np4adjurfdovfsqflfia	British Columbia	2026-10-25 01:43:22.62425+00	America/Vancouver	Canada
group_1pyfmw15gyurxekdl67t	Northern Virginia	2026-10-26 01:18:13.850951+00	America/New_York	USA
mid_michigan	Mid-Michigan	2026-09-01 02:08:21.505585+00	America/Detroit	USA
group_29ocin6xs3bpaj1iz4d8	Baltimore	2026-11-12 05:36:24.163199+00	America/New_York	USA
group_badd635833514a2b86559b863f06aa7d	Brisbane	2026-12-01 23:28:42.710602+00	Australia/Brisbane	Australia
\.


--
-- Data for Name: resources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.resources (id, group_id, title, url, description, created_at, updated_at, is_default, default_key) FROM stdin;
res_1788394540957_group_5sojjpavz5lpo2xzbkst	group_5sojjpavz5lpo2xzbkst	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-19 01:29:07.517649+00	2026-10-19 01:29:07.517649+00	t	res_1788394540957
res_1788394584883_group_5sojjpavz5lpo2xzbkst	group_5sojjpavz5lpo2xzbkst	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-19 01:29:07.517649+00	2026-10-19 01:29:07.517649+00	t	res_1788394584883
default-res_1788394517683_group_5sojjpavz5lpo2xzbkst	group_5sojjpavz5lpo2xzbkst	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-19 01:29:07.517649+00	2026-10-19 01:29:07.517649+00	t	default-res_1788394517683
res_1788394540957_group_4cdzl5x32a4rzea6jeff	group_4cdzl5x32a4rzea6jeff	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-21 04:50:34.208185+00	2026-10-21 04:50:34.208185+00	t	res_1788394540957
res_1788394584883_group_4cdzl5x32a4rzea6jeff	group_4cdzl5x32a4rzea6jeff	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-21 04:50:34.208185+00	2026-10-21 04:50:34.208185+00	t	res_1788394584883
default-res_1788394517683_group_4cdzl5x32a4rzea6jeff	group_4cdzl5x32a4rzea6jeff	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-21 04:50:34.208185+00	2026-10-21 04:50:34.208185+00	t	default-res_1788394517683
res_1788394540957_group_lz5ej9j9tamg066buegq	group_lz5ej9j9tamg066buegq	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-04 23:52:47.158069+00	2026-10-04 23:52:47.158069+00	t	res_1788394540957
res_1788394540957	mid_michigan	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-09-03 00:15:41.147089+00	2026-09-03 00:15:41.147089+00	t	res_1788394540957
res_1788394540957_metro_ministry	metro_ministry	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-09-03 00:15:41.257043+00	2026-09-03 00:15:41.257043+00	t	res_1788394540957
res_1788394584883	mid_michigan	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-09-03 00:16:25.184962+00	2026-09-03 00:16:25.184962+00	t	res_1788394584883
res_1788394584883_metro_ministry	metro_ministry	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-09-03 00:16:25.308039+00	2026-09-03 00:16:25.308039+00	t	res_1788394584883
res_1788394622568	mid_michigan	QR Codes for People	https://docs.google.com/presentation/d/19mc4tss2eO9CgMPKB1oKN1NM8cbi7YzHZmhyip3hp-E/edit?slide=id.g3daaf8de137_0_414#slide=id.g3daaf8de137_0_414	Some helpful QR codes to share with people out on the streets. 	2026-09-03 00:17:02.865947+00	2026-09-03 00:17:14.417+00	f	\N
res_1788394584883_group_lz5ej9j9tamg066buegq	group_lz5ej9j9tamg066buegq	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-04 23:52:47.158069+00	2026-10-04 23:52:47.158069+00	t	res_1788394584883
res_1788394937063	mid_michigan	Christianity v. Other Religions	https://docs.google.com/document/d/1_K1_DyW5M3hfi9PmlpXxIt_H-Hl1KOE2OvLMhMtbmUM/edit?usp=drive_link	How other religions go astray in comparison to Christianity.	2026-09-03 00:22:17.415371+00	2026-09-03 00:22:17.415371+00	f	\N
default-res_1788394517683_group_lz5ej9j9tamg066buegq	group_lz5ej9j9tamg066buegq	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-04 23:52:47.158069+00	2026-10-04 23:52:47.158069+00	t	default-res_1788394517683
res_1788394517683_metro_ministry	metro_ministry	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-09-03 00:15:18.450732+00	2026-09-06 03:25:04.85+00	f	\N
res_1788394517683	mid_michigan	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-09-03 00:15:18.317671+00	2026-09-06 03:25:08.478+00	t	default-res_1788394517683
default-res_1788394517683_metro_ministry	metro_ministry	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-09-06 03:25:08.891948+00	2026-09-06 03:25:08.478+00	t	default-res_1788394517683
default-res_1788394517683_colorado	colorado	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-09-06 03:25:08.891948+00	2026-09-06 03:25:08.478+00	t	default-res_1788394517683
res_1788394540957_pennsylvania	pennsylvania	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-09-07 03:22:23.862375+00	2026-09-07 03:22:23.862375+00	t	res_1788394540957
res_1788394584883_pennsylvania	pennsylvania	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-09-07 03:22:23.862375+00	2026-09-07 03:22:23.862375+00	t	res_1788394584883
default-res_1788394517683_pennsylvania	pennsylvania	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-09-07 03:22:23.862375+00	2026-09-07 03:22:23.862375+00	t	default-res_1788394517683
res_1788394540957_group_nhfe4z6zjt4qnckhuz5d	group_nhfe4z6zjt4qnckhuz5d	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-04 23:55:25.59071+00	2026-10-04 23:55:25.59071+00	t	res_1788394540957
res_1788394584883_group_nhfe4z6zjt4qnckhuz5d	group_nhfe4z6zjt4qnckhuz5d	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-04 23:55:25.59071+00	2026-10-04 23:55:25.59071+00	t	res_1788394584883
default-res_1788394517683_group_nhfe4z6zjt4qnckhuz5d	group_nhfe4z6zjt4qnckhuz5d	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-04 23:55:25.59071+00	2026-10-04 23:55:25.59071+00	t	default-res_1788394517683
res_1788394540957_group_l0k17v26qf071ptygdel	group_l0k17v26qf071ptygdel	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-21 04:52:55.363377+00	2026-10-21 04:52:55.363377+00	t	res_1788394540957
res_1788394584883_group_l0k17v26qf071ptygdel	group_l0k17v26qf071ptygdel	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-21 04:52:55.363377+00	2026-10-21 04:52:55.363377+00	t	res_1788394584883
default-res_1788394517683_group_l0k17v26qf071ptygdel	group_l0k17v26qf071ptygdel	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-21 04:52:55.363377+00	2026-10-21 04:52:55.363377+00	t	default-res_1788394517683
res_1788394540957_group_9pgwxuwepk1om9vv5kad	group_9pgwxuwepk1om9vv5kad	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-22 22:43:05.483263+00	2026-10-22 22:43:05.483263+00	t	res_1788394540957
res_1788394584883_group_9pgwxuwepk1om9vv5kad	group_9pgwxuwepk1om9vv5kad	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-22 22:43:05.483263+00	2026-10-22 22:43:05.483263+00	t	res_1788394584883
default-res_1788394517683_group_9pgwxuwepk1om9vv5kad	group_9pgwxuwepk1om9vv5kad	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-22 22:43:05.483263+00	2026-10-22 22:43:05.483263+00	t	default-res_1788394517683
res_1788394540957_group_np4adjurfdovfsqflfia	group_np4adjurfdovfsqflfia	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-25 01:43:22.864559+00	2026-10-25 01:43:22.864559+00	t	res_1788394540957
res_1788394584883_group_np4adjurfdovfsqflfia	group_np4adjurfdovfsqflfia	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-25 01:43:22.864559+00	2026-10-25 01:43:22.864559+00	t	res_1788394584883
default-res_1788394517683_group_np4adjurfdovfsqflfia	group_np4adjurfdovfsqflfia	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-25 01:43:22.864559+00	2026-10-25 01:43:22.864559+00	t	default-res_1788394517683
res_1788394540957_group_1pyfmw15gyurxekdl67t	group_1pyfmw15gyurxekdl67t	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-10-26 01:18:14.120924+00	2026-10-26 01:18:14.120924+00	t	res_1788394540957
res_1788394584883_group_1pyfmw15gyurxekdl67t	group_1pyfmw15gyurxekdl67t	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-10-26 01:18:14.120924+00	2026-10-26 01:18:14.120924+00	t	res_1788394584883
default-res_1788394517683_group_1pyfmw15gyurxekdl67t	group_1pyfmw15gyurxekdl67t	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-10-26 01:18:14.120924+00	2026-10-26 01:18:14.120924+00	t	default-res_1788394517683
res_1788394540957_group_29ocin6xs3bpaj1iz4d8	group_29ocin6xs3bpaj1iz4d8	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-11-12 05:36:24.394378+00	2026-11-12 05:36:24.394378+00	t	res_1788394540957
res_1788394584883_group_29ocin6xs3bpaj1iz4d8	group_29ocin6xs3bpaj1iz4d8	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-11-12 05:36:24.394378+00	2026-11-12 05:36:24.394378+00	t	res_1788394584883
default-res_1788394517683_group_29ocin6xs3bpaj1iz4d8	group_29ocin6xs3bpaj1iz4d8	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-11-12 05:36:24.394378+00	2026-11-12 05:36:24.394378+00	t	default-res_1788394517683
res_1788394540957_group_badd635833514a2b86559b863f06aa7d	group_badd635833514a2b86559b863f06aa7d	Bible Verses for Evangelism	https://docs.google.com/document/d/1H952F91WWdkoSIbvnexl-p_9pM4_fwXmmxjqzNHv21o/edit?usp=drive_link	A list of Bible verses that are helpful to remember for evangelizing.	2026-12-01 23:28:44.172308+00	2026-12-01 23:28:44.172308+00	t	res_1788394540957
res_1788394584883_group_badd635833514a2b86559b863f06aa7d	group_badd635833514a2b86559b863f06aa7d	Other Helpful Resources	https://docs.google.com/document/d/1NywEcrxb4BUefYRfj9sk7abIQEOdpuMDnsIAaOCl3i0/edit?usp=sharing	Another list of other miscellaneous helpful resources. 	2026-12-01 23:28:44.172308+00	2026-12-01 23:28:44.172308+00	t	res_1788394584883
default-res_1788394517683_group_badd635833514a2b86559b863f06aa7d	group_badd635833514a2b86559b863f06aa7d	Guided Gospel Conversation	https://docs.google.com/document/d/1AxmSjMTvmrx4KhPYzRW9i_Vao_XXOK8BdtrxJ8GH5Ag/edit?usp=drive_link	A framework for sharing the Gospel. 	2026-12-01 23:28:44.172308+00	2026-12-01 23:28:44.172308+00	t	default-res_1788394517683
\.


--
-- Data for Name: team_photos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.team_photos (id, group_id, author_id, author_name, photo_url, created_at, updated_at, photo_date, note) FROM stdin;
team_photo_1789010375492	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Brenan	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/team_photos/mid_michigan/1789010375943_9ywomp7.jpg	2026-09-10 03:19:37.361634+00	2026-09-10 03:19:37.361634+00	2026-08-22	London, ON Canada
team_photo_1789010524679	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Brenan	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/team_photos/mid_michigan/1789010526782_2d4k3vb.jpg	2026-09-10 03:22:07.92867+00	2026-09-10 03:22:07.92867+00	2026-08-14	Downtown Flint
team_photo_1790514756940	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Brenan	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/team_photos/mid_michigan/1790514757086_iilvm73.jpg	2026-09-27 13:12:37.585338+00	2026-09-27 13:12:37.585338+00	2026-09-26	Serve Tour / Toledo, OH 2026
team_photo_1792271004817	mid_michigan	076d0450-9fed-4b09-9280-534348781e8f	Brenan	https://toexpyjgwlmmehjpapoj.supabase.co/storage/v1/object/public/team_photos/mid_michigan/1792271005136_wfop3c2.jpg	2026-10-17 21:03:28.527512+00	2026-10-17 21:03:28.527512+00	2026-10-10	Breast Cancer Walk (Downtown Flint)
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (auth_user_id, full_name, email, role, group_id, created_at) FROM stdin;
e4e31ce7-7d9d-4d0a-b17b-2dde34bf95f8	Paul	paulf441@gmail.com	director	group_badd635833514a2b86559b863f06aa7d	2026-12-01 23:28:44.972244+00
57980266-c960-4c62-b4ff-7f0f4980636e	Phil	rchphil@gmail.com	director	group_lz5ej9j9tamg066buegq	2026-10-04 23:52:47.748031+00
65274006-bd5a-4ab2-a3e9-79e649a484a4	Peter Alcivar	palcivar93@gmail.com	member	metro_ministry	2026-10-06 16:55:13.424489+00
8a8d9608-7063-4900-aed8-86620b0e7862	Brian	bbeck6182@gmail.com	member	mid_michigan	2026-12-06 01:58:22.097263+00
bbcff4ff-63be-4133-953c-15b9844f2b84	Zach	zrgreer22@gmail.com	director	colorado	2026-09-06 02:58:10.787471+00
efc67408-bc8d-4c06-8c4e-c81a55203ed2	Jerome	brojerome@me.com	admin	mid_michigan	2026-10-21 23:38:12.040233+00
31dcafbd-78d2-40d8-8c4e-0dbf09a5f945	Nick	nickwisda@gmail.com	super_admin	mid_michigan	2026-09-05 13:47:34.747277+00
076d0450-9fed-4b09-9280-534348781e8f	Brenan	brenanarntz7@gmail.com	super_admin	mid_michigan	2026-09-01 02:01:08.808178+00
e502b67a-7403-4c1a-add8-e775fa654876	Harmony	happyharmony90@gmail.com	director	pennsylvania	2026-09-07 03:22:24.855343+00
1ebc6224-54ce-43a5-a64b-a371aa604aa8	Spencer C	scarbaugh2000@gmail.com	director	metro_ministry	2026-09-12 03:04:17.981094+00
f53a01aa-ef97-4713-811f-6526c8108e64	Joey	josephmarkdoherty1993@gmail.com	admin	mid_michigan	2026-09-06 14:51:12.45203+00
cbe8d37d-cce3-4fdb-aa87-c53d3f80cdca	Edson	Edsondessaint@icloud.com	director	group_nhfe4z6zjt4qnckhuz5d	2026-10-17 01:42:47.329258+00
0063b678-f74a-425d-91d8-371f120f2fd0	Jamie	jamieadam16@gmail.com	director	group_4cdzl5x32a4rzea6jeff	2026-10-21 04:50:34.844835+00
0cd6f25c-6691-4332-9095-7feb3ab290ed	Breeze	breezem@live.com	director	group_l0k17v26qf071ptygdel	2026-10-21 04:52:55.988359+00
5be5d2fb-32b5-4cbc-9af3-704d7a441dba	Stephanie	stephanie@southbrucebaking.com	director	group_9pgwxuwepk1om9vv5kad	2026-10-22 22:43:06.276904+00
3d88e92c-8d4a-492e-8a3b-47008b9ffe55	Ethan	Estangg04@gmail.com	director	group_np4adjurfdovfsqflfia	2026-10-25 01:43:23.530883+00
6ce40a69-f87b-49be-8ce5-2c9be555f45e	Isaac	isaacwolfsite@gmail.com	director	group_1pyfmw15gyurxekdl67t	2026-10-26 01:18:14.943177+00
ce7a6a18-4876-4a99-b471-a9e350debf80	Kevin	kevinclarkarizona@yahoo.com	director	group_5sojjpavz5lpo2xzbkst	2026-10-19 01:29:08.086788+00
e6b82f53-8fce-4367-9ba9-e6dcd92c6a20	Beth	everbe3@gmail.com	director	group_29ocin6xs3bpaj1iz4d8	2026-11-12 06:00:13.905755+00
5f4fd90c-8048-4c50-9794-f17cec2fccb8	Ray	raymondarntz@yahoo.com	member	mid_michigan	2026-11-23 02:34:56.24025+00
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: realtime; Owner: -
--

COPY realtime.schema_migrations (version, inserted_at) FROM stdin;
20211116024918	2026-08-30 00:44:57
20211116045059	2026-08-30 00:44:57
20211116050929	2026-08-30 00:44:57
20211116051442	2026-08-30 00:44:57
20211116212300	2026-08-30 00:44:57
20211116213355	2026-08-30 00:44:57
20211116213934	2026-08-30 00:44:57
20211116214523	2026-08-30 00:44:57
20211122062447	2026-08-30 00:44:57
20211124070109	2026-08-30 00:44:57
20211202204204	2026-08-30 00:44:57
20211202204605	2026-08-30 00:44:57
20211210212804	2026-08-30 00:44:57
20211228014915	2026-08-30 00:44:57
20220107221237	2026-08-30 00:44:57
20220228202821	2026-08-30 00:44:57
20220312004840	2026-08-30 00:44:57
20220603231003	2026-08-30 00:44:57
20220603232444	2026-08-30 00:44:57
20220615214548	2026-08-30 00:44:57
20220712093339	2026-08-30 00:44:57
20220908172859	2026-08-30 00:44:57
20220916233421	2026-08-30 00:44:57
20230119133233	2026-08-30 00:44:57
20230128025114	2026-08-30 00:44:57
20230128025212	2026-08-30 00:44:57
20230227211149	2026-08-30 00:44:57
20230228184745	2026-08-30 00:44:57
20230308225145	2026-08-30 00:44:57
20230328144023	2026-08-30 00:44:57
20231018144023	2026-08-30 00:44:57
20231204144023	2026-08-30 00:44:57
20231204144024	2026-08-30 00:44:57
20231204144025	2026-08-30 00:44:57
20240108234812	2026-08-30 00:44:57
20240109165339	2026-08-30 00:44:57
20240227174441	2026-08-30 00:44:57
20240311171622	2026-08-30 00:44:57
20240321100241	2026-08-30 00:44:57
20240401105812	2026-08-30 00:44:57
20240418121054	2026-08-30 00:44:57
20240523004032	2026-08-30 00:44:57
20240618124746	2026-08-30 00:44:57
20240801235015	2026-08-30 00:44:57
20240805133720	2026-08-30 00:44:57
20240827160934	2026-08-30 00:44:57
20240919163303	2026-08-30 00:44:57
20240919163305	2026-08-30 00:44:57
20241019105805	2026-08-30 00:44:57
20241030150047	2026-08-30 00:44:57
20241108114728	2026-08-30 00:44:57
20241121104152	2026-08-30 00:44:57
20241130184212	2026-08-30 00:44:57
20241220035512	2026-08-30 00:44:57
20241220123912	2026-08-30 00:44:57
20241224161212	2026-08-30 00:44:57
20250107150512	2026-08-30 00:44:57
20250110162412	2026-08-30 00:44:57
20250123174212	2026-08-30 00:44:57
20250128220012	2026-08-30 00:44:57
20250506224012	2026-08-30 00:44:57
20250523164012	2026-08-30 00:44:57
20250714121412	2026-08-30 00:44:57
20250905041441	2026-08-30 00:44:57
20251103001201	2026-08-30 00:44:57
20251120212548	2026-08-30 00:44:57
20251120215549	2026-08-30 00:44:57
20260218120000	2026-08-30 00:44:57
20260326120000	2026-08-30 00:44:57
20260514120000	2026-08-30 00:44:57
20260527120000	2026-08-30 00:44:57
20260528120000	2026-08-30 00:44:57
20260603120000	2026-08-30 00:44:57
20260605120000	2026-08-30 00:44:57
20260606110000	2026-08-30 00:44:57
20260616120000	2026-08-30 00:44:57
20260624120000	2026-08-30 00:44:57
20260626120000	2026-08-30 00:44:57
20260706120000	2026-08-30 00:44:57
20260707120000	2026-08-30 00:44:57
20260709120000	2026-08-30 00:44:57
20260714120000	2026-09-05 15:54:29
20260827120000	2026-09-27 14:51:06
20260914120000	2026-09-27 14:51:06
20260916120000	2026-09-27 14:51:06
20260922120000	2026-09-27 14:51:06
20260925120000	2026-10-05 18:50:18
20260928120000	2026-10-05 18:50:18
20261002120000	2026-10-08 23:41:24
20261008120000	2026-10-21 21:08:47
20261009120000	2026-10-21 21:08:47
20261007120000	2026-11-12 04:09:10
20261022120000	2026-11-12 04:09:10
20261027120000	2026-11-12 04:09:10
20261029120000	2026-11-12 04:09:10
20261103130000	2026-11-12 04:09:10
20261111120000	2026-11-26 17:03:30
20261107120000	2026-12-01 01:23:32
\.


--
-- Data for Name: subscription; Type: TABLE DATA; Schema: realtime; Owner: -
--

COPY realtime.subscription (id, subscription_id, entity, filters, claims, created_at, action_filter, selected_columns) FROM stdin;
\.


--
-- Data for Name: bucket_lifecycle_states; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.bucket_lifecycle_states (bucket_id, generation, next_run_at, claim_id, claim_until, continuation, last_started_at, last_completed_at, last_success_at, last_result, failure_count, last_error, updated_at) FROM stdin;
\.


--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.buckets (id, name, owner, created_at, updated_at, public, avif_autodetection, file_size_limit, allowed_mime_types, owner_id, type, versioning_status, lifecycle_configuration, lifecycle_configuration_generation) FROM stdin;
chat_photos	chat_photos	\N	2026-09-09 21:49:48.801401+00	2026-09-09 21:49:48.801401+00	t	f	\N	\N	\N	STANDARD	DISABLED	\N	\N
team_photos	team_photos	\N	2026-09-09 21:49:39.067147+00	2026-09-09 21:49:39.067147+00	t	f	\N	\N	\N	STANDARD	DISABLED	\N	\N
\.


--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.buckets_analytics (name, type, format, created_at, updated_at, id, deleted_at) FROM stdin;
\.


--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.buckets_vectors (id, type, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: lifecycle_abandoned_artifacts; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.lifecycle_abandoned_artifacts (bucket_id, key, name, version, attempted_at) FROM stdin;
\.


--
-- Data for Name: migrations; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.migrations (id, name, hash, executed_at) FROM stdin;
0	create-migrations-table	e18db593bcde2aca2a408c4d1100f6abba2195df	2026-08-30 00:44:49.070267
1	initialmigration	6ab16121fbaa08bbd11b712d05f358f9b555d777	2026-08-30 00:44:49.116265
3	pathtoken-column	2cb1b0004b817b29d5b0a971af16bafeede4b70d	2026-08-30 00:44:49.212387
4	add-migrations-rls	427c5b63fe1c5937495d9c635c263ee7a5905058	2026-08-30 00:44:49.25659
5	add-size-functions	79e081a1455b63666c1294a440f8ad4b1e6a7f84	2026-08-30 00:44:49.263164
6	change-column-name-in-get-size	ded78e2f1b5d7e616117897e6443a925965b30d2	2026-08-30 00:44:49.267068
7	add-rls-to-buckets	e7e7f86adbc51049f341dfe8d30256c1abca17aa	2026-08-30 00:44:49.270944
8	add-public-to-buckets	fd670db39ed65f9d08b01db09d6202503ca2bab3	2026-08-30 00:44:49.277546
9	fix-search-function	af597a1b590c70519b464a4ab3be54490712796b	2026-08-30 00:44:49.281445
10	search-files-search-function	b595f05e92f7e91211af1bbfe9c6a13bb3391e16	2026-08-30 00:44:49.284989
11	add-trigger-to-auto-update-updated_at-column	7425bdb14366d1739fa8a18c83100636d74dcaa2	2026-08-30 00:44:49.299015
12	add-automatic-avif-detection-flag	8e92e1266eb29518b6a4c5313ab8f29dd0d08df9	2026-08-30 00:44:49.309939
13	add-bucket-custom-limits	cce962054138135cd9a8c4bcd531598684b25e7d	2026-08-30 00:44:49.31617
14	use-bytes-for-max-size	941c41b346f9802b411f06f30e972ad4744dad27	2026-08-30 00:44:49.320016
15	add-can-insert-object-function	934146bc38ead475f4ef4b555c524ee5d66799e5	2026-08-30 00:44:49.357913
16	add-version	76debf38d3fd07dcfc747ca49096457d95b1221b	2026-08-30 00:44:49.361503
17	drop-owner-foreign-key	f1cbb288f1b7a4c1eb8c38504b80ae2a0153d101	2026-08-30 00:44:49.364733
18	add_owner_id_column_deprecate_owner	e7a511b379110b08e2f214be852c35414749fe66	2026-08-30 00:44:49.367568
19	alter-default-value-objects-id	02e5e22a78626187e00d173dc45f58fa66a4f043	2026-08-30 00:44:49.373006
20	list-objects-with-delimiter	cd694ae708e51ba82bf012bba00caf4f3b6393b7	2026-08-30 00:44:49.378389
21	s3-multipart-uploads	8c804d4a566c40cd1e4cc5b3725a664a9303657f	2026-08-30 00:44:49.383643
22	s3-multipart-uploads-big-ints	9737dc258d2397953c9953d9b86920b8be0cdb73	2026-08-30 00:44:49.398402
23	optimize-search-function	9d7e604cddc4b56a5422dc68c9313f4a1b6f132c	2026-08-30 00:44:49.408507
24	operation-function	8312e37c2bf9e76bbe841aa5fda889206d2bf8aa	2026-08-30 00:44:49.412017
25	custom-metadata	d974c6057c3db1c1f847afa0e291e6165693b990	2026-08-30 00:44:49.415038
26	objects-prefixes	215cabcb7f78121892a5a2037a09fedf9a1ae322	2026-08-30 00:44:49.41818
27	search-v2	859ba38092ac96eb3964d83bf53ccc0b141663a6	2026-08-30 00:44:49.420863
28	object-bucket-name-sorting	c73a2b5b5d4041e39705814fd3a1b95502d38ce4	2026-08-30 00:44:49.423814
29	create-prefixes	ad2c1207f76703d11a9f9007f821620017a66c21	2026-08-30 00:44:49.426539
30	update-object-levels	2be814ff05c8252fdfdc7cfb4b7f5c7e17f0bed6	2026-08-30 00:44:49.430763
31	objects-level-index	b40367c14c3440ec75f19bbce2d71e914ddd3da0	2026-08-30 00:44:49.433383
32	backward-compatible-index-on-objects	e0c37182b0f7aee3efd823298fb3c76f1042c0f7	2026-08-30 00:44:49.435858
33	backward-compatible-index-on-prefixes	b480e99ed951e0900f033ec4eb34b5bdcb4e3d49	2026-08-30 00:44:49.43869
34	optimize-search-function-v1	ca80a3dc7bfef894df17108785ce29a7fc8ee456	2026-08-30 00:44:49.441319
35	add-insert-trigger-prefixes	458fe0ffd07ec53f5e3ce9df51bfdf4861929ccc	2026-08-30 00:44:49.444095
36	optimise-existing-functions	6ae5fca6af5c55abe95369cd4f93985d1814ca8f	2026-08-30 00:44:49.446671
37	add-bucket-name-length-trigger	3944135b4e3e8b22d6d4cbb568fe3b0b51df15c1	2026-08-30 00:44:49.449312
38	iceberg-catalog-flag-on-buckets	02716b81ceec9705aed84aa1501657095b32e5c5	2026-08-30 00:44:49.475674
39	add-search-v2-sort-support	6706c5f2928846abee18461279799ad12b279b78	2026-08-30 00:44:49.499276
40	fix-prefix-race-conditions-optimized	7ad69982ae2d372b21f48fc4829ae9752c518f6b	2026-08-30 00:44:49.50238
41	add-object-level-update-trigger	07fcf1a22165849b7a029deed059ffcde08d1ae0	2026-08-30 00:44:49.505315
42	rollback-prefix-triggers	771479077764adc09e2ea2043eb627503c034cd4	2026-08-30 00:44:49.508169
43	fix-object-level	84b35d6caca9d937478ad8a797491f38b8c2979f	2026-08-30 00:44:49.511028
44	vector-bucket-type	99c20c0ffd52bb1ff1f32fb992f3b351e3ef8fb3	2026-08-30 00:44:49.514157
45	vector-buckets	049e27196d77a7cb76497a85afae669d8b230953	2026-08-30 00:44:49.517657
46	buckets-objects-grants	fedeb96d60fefd8e02ab3ded9fbde05632f84aed	2026-08-30 00:44:49.531399
47	iceberg-table-metadata	649df56855c24d8b36dd4cc1aeb8251aa9ad42c2	2026-08-30 00:44:49.535835
48	iceberg-catalog-ids	e0e8b460c609b9999ccd0df9ad14294613eed939	2026-08-30 00:44:49.539117
49	buckets-objects-grants-postgres	072b1195d0d5a2f888af6b2302a1938dd94b8b3d	2026-08-30 00:44:49.558273
50	search-v2-optimised	6323ac4f850aa14e7387eb32102869578b5bd478	2026-08-30 00:44:49.568981
51	index-backward-compatible-search	2ee395d433f76e38bcd3856debaf6e0e5b674011	2026-08-30 00:44:49.893018
52	drop-not-used-indexes-and-functions	5cc44c8696749ac11dd0dc37f2a3802075f3a171	2026-08-30 00:44:49.894518
53	drop-index-lower-name	d0cb18777d9e2a98ebe0bc5cc7a42e57ebe41854	2026-08-30 00:44:49.904517
54	drop-index-object-level	6289e048b1472da17c31a7eba1ded625a6457e67	2026-08-30 00:44:49.906362
55	prevent-direct-deletes	262a4798d5e0f2e7c8970232e03ce8be695d5819	2026-08-30 00:44:49.907702
56	fix-optimized-search-function	b823ed1e418101032fa01374edc9a436e54e3ed4	2026-08-30 00:44:49.911818
57	s3-multipart-uploads-metadata	f127886e00d1b374fadbc7c6b31e09336aad5287	2026-08-30 00:44:49.916812
58	operation-ergonomics	00ca5d483b3fe0d522133d9002ccc5df98365120	2026-08-30 00:44:49.920762
59	drop-unused-functions	38456f13e39691c2bbb4b5151d0d1cdbabd4a8c4	2026-08-30 00:44:49.924833
60	optimize-existing-functions-again	db35e1c91a9201e59f4fef8d972c2f277d68b157	2026-08-30 00:44:49.928606
61	mark-filename-immutable	fe0096517ae9d60aaec1d110172ba9036dc66bb7	2026-08-30 00:44:49.933095
63	fix-search-name-relative-to-prefix	c7485e417624f795ce8bb2da21927f48e088904d	2026-08-30 00:44:49.943371
64	fix-search-by-timestamp-sqli	0af424ecd388a39bb1645184b222185a12149675	2026-08-30 00:44:49.948535
66	objects-current-version-index	191466c93aa2c46a00e36505577c5fcab8d7cb4b	2026-09-09 21:45:35.036736
67	objects-null-version-index	15bfe8c35b66642b6c78ba60060fa8793bd2207a	2026-09-09 21:45:35.045191
65	objects-key-version-index	da319c4b89ba800ce795d1b699f3a70675138058	2026-09-09 21:45:35.025268
68	bucket-lifecycle-configuration	3c08f6f889922f399519722a932b51007c11bebc	2026-09-16 19:46:46.648566
69	validate-bucket-lifecycle-constraints	4febacaaaa0e61e2b783bef081fe03a287e65eb3	2026-09-16 19:46:46.738238
70	list-objects-with-versions	5c17c3777616cd8d7b18b82835525fa3205af57b	2026-09-16 19:46:46.748259
71	objects-delete-marker-index	6d14858e66c66f8d6accf8a2630aefd1527fddba	2026-09-16 19:46:46.844641
2	storage-schema	cdc19a79b298ce37cc730487821a1a7b06b98105	2026-08-30 00:44:49.17597
62	object-versioning-core	c6567e688f8c4a76887e7c1b117b2d58f4feccba	2026-08-30 00:44:49.936507
72	drop-bucketid-objname-index	302beb09e1b469d7d4db19566f2389d280b64aa3	2026-09-16 19:46:46.966825
73	revoke-grants-to-unused-operations	ba9244051be09f22f714fc0170a2539f8b5f0e68	2026-10-13 20:43:03.724965
74	unlock-object-versioning	dacb58ecb37678de855505b3e1c5aec0d5df7894	2026-10-31 14:54:13.17137
75	enforce-bucket-lifecycle-update-role	8454a556116c985db857d3b99de94a31a68ad273	2026-11-04 01:54:26.40863
76	noncurrent-lifecycle	052cbe11956fd14b85861fc19537c0303b73010e	2026-11-04 01:54:26.442164
77	noncurrent-lifecycle-archived-order-index	d68b03438a987aa1324a0fca68f7078cb2ffb849	2026-11-04 01:54:26.559492
78	noncurrent-lifecycle-archived-due-index	c82ba0e577ec5c3496b1077ff385ce4645497698	2026-11-04 01:54:26.567836
79	lifecycle-writer-coordination	3b38458424d2099e6b2e3cb4233590060f527fe1	2026-11-04 01:54:26.569926
80	revoke-extra-lifecycle-postgres-grants	18cfbf5c5b356469e1e95f3aa1b59ba111d82a06	2026-11-13 17:55:42.509265
81	s3-multipart-uploads-parts-index	ffc7c8ec576435de8231e5d2f5b3f76679fde502	2026-11-24 19:25:04.757245
\.


--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.objects (id, bucket_id, name, owner, created_at, updated_at, last_accessed_at, metadata, version, owner_id, user_metadata, archived_at, is_delete_marker, is_versioned) FROM stdin;
06da5b14-d28b-47b7-b625-731c5187dc49	chat_photos	mid_michigan/1788999355283_frqjxr5.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 00:15:55.635896+00	2026-09-10 00:15:55.635896+00	2026-09-10 00:15:55.635896+00	{"eTag": "\\"5c50712dde3ca5185f8dd18e57b9d6d5\\"", "size": 506842, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T00:15:56.000Z", "contentLength": 506842, "httpStatusCode": 200}	266b35d1-791c-4d7c-9e5a-67ec1af1a413	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
f3c0ed05-b026-4df6-a17d-cbccaeeef5b3	team_photos	mid_michigan/1789000428538_6y197lr.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 00:33:48.822178+00	2026-09-10 00:33:48.822178+00	2026-09-10 00:33:48.822178+00	{"eTag": "\\"89dc07700a0025def3ad33903ca81620\\"", "size": 281192, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T00:33:49.000Z", "contentLength": 281192, "httpStatusCode": 200}	dc747519-3ec9-4000-9861-a5ff5669e770	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
b6badfd3-cba1-44b4-8b50-9c0eb48f6393	team_photos	mid_michigan/1789010375943_9ywomp7.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:19:36.808588+00	2026-09-10 03:19:36.808588+00	2026-09-10 03:19:36.808588+00	{"eTag": "\\"c7fe3f71667c69ca1ac329d36c738a0a\\"", "size": 295182, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:19:37.000Z", "contentLength": 295182, "httpStatusCode": 200}	e4a2b913-343a-4025-98ad-f8090ceb8c10	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
2c626c84-c97f-4d55-b8bb-900c9f4a14c0	team_photos	mid_michigan/1789010526782_2d4k3vb.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:22:07.422992+00	2026-09-10 03:22:07.422992+00	2026-09-10 03:22:07.422992+00	{"eTag": "\\"9b4fe298c164db6ae20787a5fb7baebb\\"", "size": 228694, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:22:08.000Z", "contentLength": 228694, "httpStatusCode": 200}	f060ebe9-da6f-486f-929e-791edd2e3135	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
62d4ab4b-3890-4b23-b846-95e2ed74d44d	chat_photos	mid_michigan/1789010906324_n1oc3mm.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:28:28.25385+00	2026-09-10 03:28:28.25385+00	2026-09-10 03:28:28.25385+00	{"eTag": "\\"b1695f12c149d7c88dfe7b3d9913fc20\\"", "size": 241470, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:28:29.000Z", "contentLength": 241470, "httpStatusCode": 200}	ebbb675a-4464-4ecc-926e-979c18c7393b	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
6a03c25e-9a79-4747-9717-d934a5cd3263	chat_photos	mid_michigan/1789010924652_y4l7631.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:28:45.053713+00	2026-09-10 03:28:45.053713+00	2026-09-10 03:28:45.053713+00	{"eTag": "\\"92d098725d0cf5fa0255aeffe36438b9\\"", "size": 307580, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:28:46.000Z", "contentLength": 307580, "httpStatusCode": 200}	9bb10cfb-4299-4274-8380-83ea6e26a524	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
abb98ed8-928a-4690-94f4-cd89c17e5d60	chat_photos	mid_michigan/1789010938622_qoyoz24.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:28:59.152634+00	2026-09-10 03:28:59.152634+00	2026-09-10 03:28:59.152634+00	{"eTag": "\\"7e910db3b737005186649414a1d4f459\\"", "size": 314853, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:29:00.000Z", "contentLength": 314853, "httpStatusCode": 200}	b9533ee6-81bd-441b-b848-586d7d226303	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
5f9a2568-94ff-4bfd-8c0d-f688dc38a9ca	chat_photos	mid_michigan/1789010954744_a2458fc.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:29:15.360162+00	2026-09-10 03:29:15.360162+00	2026-09-10 03:29:15.360162+00	{"eTag": "\\"fc6d4d858122b5c5f394582f1a69472d\\"", "size": 252899, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:29:16.000Z", "contentLength": 252899, "httpStatusCode": 200}	99106eb8-571f-4a96-a8aa-0fac1d143b13	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
f1b1d691-7430-4b4b-a16f-f654c189dd3c	chat_photos	mid_michigan/1789011004877_0g9eezg.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:30:05.673244+00	2026-09-10 03:30:05.673244+00	2026-09-10 03:30:05.673244+00	{"eTag": "\\"10e544a6872ef4462a6a90a3ad9b14ad\\"", "size": 200520, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:30:06.000Z", "contentLength": 200520, "httpStatusCode": 200}	ab3ddbce-d9dc-41fc-b678-f06e71c78862	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
0ff67164-f25a-42ca-9114-73cf01bbbc85	chat_photos	mid_michigan/1789011083913_kcw2eo9.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-10 03:31:24.492167+00	2026-09-10 03:31:24.492167+00	2026-09-10 03:31:24.492167+00	{"eTag": "\\"d0717bf457c092d66264a57659128fb6\\"", "size": 438445, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-10T03:31:25.000Z", "contentLength": 438445, "httpStatusCode": 200}	a65e9041-17bb-435c-a479-758d0796f731	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
9b4f329d-a927-4c2d-828e-5debd58f5055	chat_photos	mid_michigan/1789855302052_y2s122c.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-19 22:01:43.794518+00	2026-09-19 22:01:43.794518+00	2026-09-19 22:01:43.794518+00	{"eTag": "\\"7be4414b3442cc07ef00f18b980a3026\\"", "size": 83878, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-19T22:01:44.000Z", "contentLength": 83878, "httpStatusCode": 200}	4497ecbc-6320-414f-b627-bca53dc45716	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
12e4ec81-e4bc-42a4-96a0-3bf7cd5e9da8	chat_photos	mid_michigan/1790514731803_a8v4mep.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-27 13:12:12.431359+00	2026-09-27 13:12:12.431359+00	2026-09-27 13:12:12.431359+00	{"eTag": "\\"49ac950a6a3e30af4e13169139a1f9aa\\"", "size": 437220, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-27T13:12:13.000Z", "contentLength": 437220, "httpStatusCode": 200}	5f955aac-c3da-4109-9c13-59f673f3f338	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
e50dfbb6-5429-4f76-8eec-e1a090f46ed4	team_photos	mid_michigan/1790514757086_iilvm73.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-09-27 13:12:37.36769+00	2026-09-27 13:12:37.36769+00	2026-09-27 13:12:37.36769+00	{"eTag": "\\"64711a139e52458a69312abbed385f95\\"", "size": 341022, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-09-27T13:12:38.000Z", "contentLength": 341022, "httpStatusCode": 200}	1de54af2-68e3-43d6-b625-a799d4c54877	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
8b9e5a7f-a9b3-4ef1-8307-d1c95c0b5545	chat_photos	mid_michigan/1792268838385_kzlubo9.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-10-17 20:27:19.631466+00	2026-10-17 20:27:19.631466+00	2026-10-17 20:27:19.631466+00	{"eTag": "\\"2c9609d9dc727ad1575399b17f95c272\\"", "size": 305757, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-10-17T20:27:20.000Z", "contentLength": 305757, "httpStatusCode": 200}	77b7c458-85c7-4873-919a-47ad9661acb3	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
a0db82d3-03c9-441f-b29a-caa5cc86f93b	team_photos	mid_michigan/1792271005136_wfop3c2.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-10-17 21:03:28.254115+00	2026-10-17 21:03:28.254115+00	2026-10-17 21:03:28.254115+00	{"eTag": "\\"8555e4bfee047d3268e24d031c1a18aa\\"", "size": 323908, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-10-17T21:03:29.000Z", "contentLength": 323908, "httpStatusCode": 200}	b7ccc897-e151-4315-b873-47b0fc38a8cd	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
de0a6617-ab88-48e8-89e0-f432def9b12d	chat_photos	mid_michigan/1794281056752_i9ilbbs.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-11-10 03:24:17.249749+00	2026-11-10 03:24:17.249749+00	2026-11-10 03:24:17.249749+00	{"eTag": "\\"f0c6ce47889cee804293c8cdcd93da36\\"", "size": 349650, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-11-10T03:24:18.000Z", "contentLength": 349650, "httpStatusCode": 200}	f2d9efdd-225f-4eb5-8c4a-80201a7c0300	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
5430af1e-6185-4616-8cc0-530d59afdae7	chat_photos	mid_michigan/1795279990524_5a5rpkw.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-11-21 16:53:12.156442+00	2026-11-21 16:53:12.156442+00	2026-11-21 16:53:12.156442+00	{"eTag": "\\"24746f17720e954da15ce1f8170f5310\\"", "size": 384989, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-11-21T16:53:13.000Z", "contentLength": 384989, "httpStatusCode": 200}	520c07a3-283e-4163-b120-da40ecb5a575	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
059336b1-a279-41d1-aa11-d924b2ee97a3	chat_photos	mid_michigan/1795288720828_ugoy2b4.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-11-21 19:18:41.741101+00	2026-11-21 19:18:41.741101+00	2026-11-21 19:18:41.741101+00	{"eTag": "\\"a6ed8f1133229a9eb53aaf21e4c209b6\\"", "size": 284499, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-11-21T19:18:42.000Z", "contentLength": 284499, "httpStatusCode": 200}	99fa9bdc-a197-4290-aef0-98581c78a9ab	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
61f16229-d771-46d1-be0c-166769b24534	chat_photos	mid_michigan/1795288832373_y9z100i.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-11-21 19:20:32.853804+00	2026-11-21 19:20:32.853804+00	2026-11-21 19:20:32.853804+00	{"eTag": "\\"93f3c566b8ae31c5dcf0311542b1dfc6\\"", "size": 314471, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-11-21T19:20:33.000Z", "contentLength": 314471, "httpStatusCode": 200}	80042a89-f85a-493e-8898-7584b6c2ff2b	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
b5ae1dc3-35b5-4c71-bcd0-4171ffcb9fd4	chat_photos	mid_michigan/1795288934646_38w2203.jpg	076d0450-9fed-4b09-9280-534348781e8f	2026-11-21 19:22:15.49321+00	2026-11-21 19:22:15.49321+00	2026-11-21 19:22:15.49321+00	{"eTag": "\\"dd17501cb37200d9e4d94b3f3febff49\\"", "size": 328893, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-11-21T19:22:16.000Z", "contentLength": 328893, "httpStatusCode": 200}	f16d6566-2f0d-4a17-9567-a8fe693678f5	076d0450-9fed-4b09-9280-534348781e8f	{}	\N	f	f
cd190ea2-2eb9-40b7-b1b8-c94c70ad7f51	chat_photos	pennsylvania/1796212844687_5xg0g0j.jpg	e502b67a-7403-4c1a-add8-e775fa654876	2026-12-02 12:00:46.502836+00	2026-12-02 12:00:46.502836+00	2026-12-02 12:00:46.502836+00	{"eTag": "\\"9e95749a140fd26d64ad2abf22abbc8d\\"", "size": 275769, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-02T12:00:47.000Z", "contentLength": 275769, "httpStatusCode": 200}	8239d1a4-b5b4-4dcf-b613-c2f98fee37f5	e502b67a-7403-4c1a-add8-e775fa654876	{}	\N	f	f
4f6e55cf-bb6d-48eb-b525-6280049367fe	chat_photos	pennsylvania/1796213415813_qqodkgi.jpg	e502b67a-7403-4c1a-add8-e775fa654876	2026-12-02 12:10:17.777468+00	2026-12-02 12:10:17.777468+00	2026-12-02 12:10:17.777468+00	{"eTag": "\\"719bc5e839c7c1fe80c832adc02b6ce6\\"", "size": 375064, "mimetype": "image/jpeg", "cacheControl": "max-age=3600", "lastModified": "2026-12-02T12:10:18.000Z", "contentLength": 375064, "httpStatusCode": 200}	5852b66f-466e-43b4-81a8-75bad2394f84	e502b67a-7403-4c1a-add8-e775fa654876	{}	\N	f	f
\.


--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.s3_multipart_uploads (id, in_progress_size, upload_signature, bucket_id, key, version, owner_id, created_at, user_metadata, metadata) FROM stdin;
\.


--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.s3_multipart_uploads_parts (id, upload_id, size, part_number, bucket_id, key, etag, owner_id, version, created_at) FROM stdin;
\.


--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: -
--

COPY storage.vector_indexes (id, name, bucket_id, data_type, dimension, distance_metric, metadata_configuration, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: secrets; Type: TABLE DATA; Schema: vault; Owner: -
--

COPY vault.secrets (id, name, description, secret, key_id, nonce, created_at, updated_at) FROM stdin;
\.


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: -
--

SELECT pg_catalog.setval('auth.refresh_tokens_id_seq', 854, true);


--
-- Name: subscription_id_seq; Type: SEQUENCE SET; Schema: realtime; Owner: -
--

SELECT pg_catalog.setval('realtime.subscription_id_seq', 1, false);


--
-- Name: mfa_amr_claims amr_id_pk; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT amr_id_pk PRIMARY KEY (id);


--
-- Name: audit_log_entries audit_log_entries_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.audit_log_entries
    ADD CONSTRAINT audit_log_entries_pkey PRIMARY KEY (id);


--
-- Name: custom_oauth_providers custom_oauth_providers_identifier_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_identifier_key UNIQUE (identifier);


--
-- Name: custom_oauth_providers custom_oauth_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_pkey PRIMARY KEY (id);


--
-- Name: flow_state flow_state_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.flow_state
    ADD CONSTRAINT flow_state_pkey PRIMARY KEY (id);


--
-- Name: identities identities_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_pkey PRIMARY KEY (id);


--
-- Name: identities identities_provider_id_provider_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_provider_id_provider_unique UNIQUE (provider_id, provider);


--
-- Name: instances instances_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.instances
    ADD CONSTRAINT instances_pkey PRIMARY KEY (id);


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_authentication_method_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_authentication_method_pkey UNIQUE (session_id, authentication_method);


--
-- Name: mfa_challenges mfa_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_pkey PRIMARY KEY (id);


--
-- Name: mfa_factors mfa_factors_last_challenged_at_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_last_challenged_at_key UNIQUE (last_challenged_at);


--
-- Name: mfa_factors mfa_factors_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_key UNIQUE (mfa_factor_id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_key UNIQUE (user_id);


--
-- Name: mfa_recovery_codes mfa_recovery_codes_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_pkey PRIMARY KEY (id);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_code_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_code_key UNIQUE (authorization_code);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_id_key UNIQUE (authorization_id);


--
-- Name: oauth_authorizations oauth_authorizations_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_pkey PRIMARY KEY (id);


--
-- Name: oauth_client_states oauth_client_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_client_states
    ADD CONSTRAINT oauth_client_states_pkey PRIMARY KEY (id);


--
-- Name: oauth_clients oauth_clients_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_clients
    ADD CONSTRAINT oauth_clients_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_user_client_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_client_unique UNIQUE (user_id, client_id);


--
-- Name: one_time_tokens one_time_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_unique UNIQUE (token);


--
-- Name: saml_providers saml_providers_entity_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_entity_id_key UNIQUE (entity_id);


--
-- Name: saml_providers saml_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_pkey PRIMARY KEY (id);


--
-- Name: saml_relay_states saml_relay_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: scim_tokens scim_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_pkey PRIMARY KEY (id);


--
-- Name: scim_users scim_users_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sso_domains sso_domains_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_pkey PRIMARY KEY (id);


--
-- Name: sso_providers sso_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_providers
    ADD CONSTRAINT sso_providers_pkey PRIMARY KEY (id);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: webauthn_challenges webauthn_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_pkey PRIMARY KEY (id);


--
-- Name: webauthn_credentials webauthn_credentials_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_pkey PRIMARY KEY (id);


--
-- Name: admin_group_categories admin_group_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_group_categories
    ADD CONSTRAINT admin_group_categories_pkey PRIMARY KEY (group_id);


--
-- Name: chat_logs chat_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_logs
    ADD CONSTRAINT chat_logs_pkey PRIMARY KEY (id);


--
-- Name: chat_reactions chat_reactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_reactions
    ADD CONSTRAINT chat_reactions_pkey PRIMARY KEY (chat_id, user_id, emoji);


--
-- Name: event_rsvps event_rsvps_event_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_event_id_user_id_key UNIQUE (event_id, user_id);


--
-- Name: event_rsvps event_rsvps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: groups groups_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_name_key UNIQUE (name);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: resources resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resources
    ADD CONSTRAINT resources_pkey PRIMARY KEY (id);


--
-- Name: team_photos team_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_photos
    ADD CONSTRAINT team_photos_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (auth_user_id);


--
-- Name: messages messages_payload_exclusive; Type: CHECK CONSTRAINT; Schema: realtime; Owner: -
--

ALTER TABLE realtime.messages
    ADD CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL))) NOT VALID;


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: realtime; Owner: -
--

ALTER TABLE ONLY realtime.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: subscription pk_subscription; Type: CONSTRAINT; Schema: realtime; Owner: -
--

ALTER TABLE ONLY realtime.subscription
    ADD CONSTRAINT pk_subscription PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: realtime; Owner: -
--

ALTER TABLE ONLY realtime.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_pkey PRIMARY KEY (bucket_id);


--
-- Name: buckets_analytics buckets_analytics_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets_analytics
    ADD CONSTRAINT buckets_analytics_pkey PRIMARY KEY (id);


--
-- Name: buckets buckets_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets
    ADD CONSTRAINT buckets_pkey PRIMARY KEY (id);


--
-- Name: buckets_vectors buckets_vectors_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets_vectors
    ADD CONSTRAINT buckets_vectors_pkey PRIMARY KEY (id);


--
-- Name: lifecycle_abandoned_artifacts lifecycle_abandoned_artifacts_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.lifecycle_abandoned_artifacts
    ADD CONSTRAINT lifecycle_abandoned_artifacts_pkey PRIMARY KEY (bucket_id, key);


--
-- Name: migrations migrations_name_key; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_name_key UNIQUE (name);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (id);


--
-- Name: objects objects_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT objects_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_pkey PRIMARY KEY (id);


--
-- Name: vector_indexes vector_indexes_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_pkey PRIMARY KEY (id);


--
-- Name: audit_logs_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX audit_logs_instance_id_idx ON auth.audit_log_entries USING btree (instance_id);


--
-- Name: confirmation_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX confirmation_token_idx ON auth.users USING btree (confirmation_token) WHERE ((confirmation_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: custom_oauth_providers_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_created_at_idx ON auth.custom_oauth_providers USING btree (created_at);


--
-- Name: custom_oauth_providers_enabled_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_enabled_idx ON auth.custom_oauth_providers USING btree (enabled);


--
-- Name: custom_oauth_providers_identifier_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_identifier_idx ON auth.custom_oauth_providers USING btree (identifier);


--
-- Name: custom_oauth_providers_provider_type_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_provider_type_idx ON auth.custom_oauth_providers USING btree (provider_type);


--
-- Name: email_change_token_current_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX email_change_token_current_idx ON auth.users USING btree (email_change_token_current) WHERE ((email_change_token_current)::text !~ '^[0-9 ]*$'::text);


--
-- Name: email_change_token_new_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX email_change_token_new_idx ON auth.users USING btree (email_change_token_new) WHERE ((email_change_token_new)::text !~ '^[0-9 ]*$'::text);


--
-- Name: factor_id_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX factor_id_created_at_idx ON auth.mfa_factors USING btree (user_id, created_at);


--
-- Name: flow_state_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX flow_state_created_at_idx ON auth.flow_state USING btree (created_at DESC);


--
-- Name: identities_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX identities_email_idx ON auth.identities USING btree (email text_pattern_ops);


--
-- Name: INDEX identities_email_idx; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON INDEX auth.identities_email_idx IS 'Auth: Ensures indexed queries on the email column';


--
-- Name: identities_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX identities_user_id_idx ON auth.identities USING btree (user_id);


--
-- Name: idx_auth_code; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_auth_code ON auth.flow_state USING btree (auth_code);


--
-- Name: idx_oauth_client_states_created_at; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_oauth_client_states_created_at ON auth.oauth_client_states USING btree (created_at);


--
-- Name: idx_user_id_auth_method; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_user_id_auth_method ON auth.flow_state USING btree (user_id, authentication_method);


--
-- Name: idx_users_created_at_desc; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_created_at_desc ON auth.users USING btree (created_at DESC);


--
-- Name: idx_users_email; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_email ON auth.users USING btree (email);


--
-- Name: idx_users_last_sign_in_at_desc; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_last_sign_in_at_desc ON auth.users USING btree (last_sign_in_at DESC);


--
-- Name: idx_users_name; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_name ON auth.users USING btree (((raw_user_meta_data ->> 'name'::text))) WHERE ((raw_user_meta_data ->> 'name'::text) IS NOT NULL);


--
-- Name: mfa_challenge_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_challenge_created_at_idx ON auth.mfa_challenges USING btree (created_at DESC);


--
-- Name: mfa_factors_user_friendly_name_unique; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX mfa_factors_user_friendly_name_unique ON auth.mfa_factors USING btree (friendly_name, user_id) WHERE (TRIM(BOTH FROM friendly_name) <> ''::text);


--
-- Name: mfa_factors_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_factors_user_id_idx ON auth.mfa_factors USING btree (user_id);


--
-- Name: mfa_recovery_codes_set_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_recovery_codes_set_id_idx ON auth.mfa_recovery_codes USING btree (mfa_recovery_code_set_id);


--
-- Name: oauth_auth_pending_exp_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_auth_pending_exp_idx ON auth.oauth_authorizations USING btree (expires_at) WHERE (status = 'pending'::auth.oauth_authorization_status);


--
-- Name: oauth_clients_deleted_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_clients_deleted_at_idx ON auth.oauth_clients USING btree (deleted_at);


--
-- Name: oauth_consents_active_client_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_active_client_idx ON auth.oauth_consents USING btree (client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_active_user_client_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_active_user_client_idx ON auth.oauth_consents USING btree (user_id, client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_user_order_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_user_order_idx ON auth.oauth_consents USING btree (user_id, granted_at DESC);


--
-- Name: one_time_tokens_link_token_hash_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_link_token_hash_hash_idx ON auth.one_time_tokens USING hash (link_token_hash);


--
-- Name: one_time_tokens_relates_to_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_relates_to_hash_idx ON auth.one_time_tokens USING hash (relates_to);


--
-- Name: one_time_tokens_token_hash_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_token_hash_hash_idx ON auth.one_time_tokens USING hash (token_hash);


--
-- Name: one_time_tokens_user_id_token_type_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX one_time_tokens_user_id_token_type_key ON auth.one_time_tokens USING btree (user_id, token_type);


--
-- Name: reauthentication_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX reauthentication_token_idx ON auth.users USING btree (reauthentication_token) WHERE ((reauthentication_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: recovery_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX recovery_token_idx ON auth.users USING btree (recovery_token) WHERE ((recovery_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: refresh_tokens_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_instance_id_idx ON auth.refresh_tokens USING btree (instance_id);


--
-- Name: refresh_tokens_instance_id_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_instance_id_user_id_idx ON auth.refresh_tokens USING btree (instance_id, user_id);


--
-- Name: refresh_tokens_parent_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_parent_idx ON auth.refresh_tokens USING btree (parent);


--
-- Name: refresh_tokens_session_id_revoked_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_session_id_revoked_idx ON auth.refresh_tokens USING btree (session_id, revoked);


--
-- Name: refresh_tokens_updated_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_updated_at_idx ON auth.refresh_tokens USING btree (updated_at DESC);


--
-- Name: saml_providers_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_providers_sso_provider_id_idx ON auth.saml_providers USING btree (sso_provider_id);


--
-- Name: saml_relay_states_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_created_at_idx ON auth.saml_relay_states USING btree (created_at DESC);


--
-- Name: saml_relay_states_for_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_for_email_idx ON auth.saml_relay_states USING btree (for_email);


--
-- Name: saml_relay_states_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_sso_provider_id_idx ON auth.saml_relay_states USING btree (sso_provider_id);


--
-- Name: scim_tokens_expires_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_expires_at_idx ON auth.scim_tokens USING btree (expires_at);


--
-- Name: scim_tokens_revoked_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_revoked_at_idx ON auth.scim_tokens USING btree (revoked_at);


--
-- Name: scim_tokens_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_sso_provider_id_idx ON auth.scim_tokens USING btree (sso_provider_id);


--
-- Name: scim_tokens_token_hash_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_tokens_token_hash_key ON auth.scim_tokens USING btree (token_hash);


--
-- Name: scim_users_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_created_at_idx ON auth.scim_users USING btree (sso_provider_id, created_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_deleted_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_deleted_at_idx ON auth.scim_users USING btree (deleted_at);


--
-- Name: scim_users_external_id_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_users_external_id_key ON auth.scim_users USING btree (sso_provider_id, external_id) WHERE ((external_id IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: scim_users_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_id_idx ON auth.scim_users USING btree (sso_provider_id, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_sso_provider_id_idx ON auth.scim_users USING btree (sso_provider_id);


--
-- Name: scim_users_updated_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_updated_at_idx ON auth.scim_users USING btree (sso_provider_id, updated_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_user_id_idx ON auth.scim_users USING btree (user_id);


--
-- Name: scim_users_user_name_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_user_name_idx ON auth.scim_users USING btree (sso_provider_id, user_name COLLATE "C", id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_name_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_users_user_name_key ON auth.scim_users USING btree (sso_provider_id, user_name) WHERE (deleted_at IS NULL);


--
-- Name: sessions_not_after_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_not_after_idx ON auth.sessions USING btree (not_after DESC);


--
-- Name: sessions_oauth_client_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_oauth_client_id_idx ON auth.sessions USING btree (oauth_client_id);


--
-- Name: sessions_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_user_id_idx ON auth.sessions USING btree (user_id);


--
-- Name: sso_domains_domain_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX sso_domains_domain_idx ON auth.sso_domains USING btree (lower(domain));


--
-- Name: sso_domains_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sso_domains_sso_provider_id_idx ON auth.sso_domains USING btree (sso_provider_id);


--
-- Name: sso_providers_resource_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX sso_providers_resource_id_idx ON auth.sso_providers USING btree (lower(resource_id));


--
-- Name: sso_providers_resource_id_pattern_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sso_providers_resource_id_pattern_idx ON auth.sso_providers USING btree (resource_id text_pattern_ops);


--
-- Name: unique_phone_factor_per_user; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX unique_phone_factor_per_user ON auth.mfa_factors USING btree (user_id, phone);


--
-- Name: user_id_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX user_id_created_at_idx ON auth.sessions USING btree (user_id, created_at);


--
-- Name: users_email_partial_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX users_email_partial_key ON auth.users USING btree (email) WHERE (is_sso_user = false);


--
-- Name: INDEX users_email_partial_key; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON INDEX auth.users_email_partial_key IS 'Auth: A partial unique index that applies only when is_sso_user is false';


--
-- Name: users_instance_id_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_instance_id_email_idx ON auth.users USING btree (instance_id, lower((email)::text));


--
-- Name: users_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_instance_id_idx ON auth.users USING btree (instance_id);


--
-- Name: users_is_anonymous_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_is_anonymous_idx ON auth.users USING btree (is_anonymous);


--
-- Name: webauthn_challenges_expires_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_challenges_expires_at_idx ON auth.webauthn_challenges USING btree (expires_at);


--
-- Name: webauthn_challenges_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_challenges_user_id_idx ON auth.webauthn_challenges USING btree (user_id);


--
-- Name: webauthn_credentials_credential_id_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX webauthn_credentials_credential_id_key ON auth.webauthn_credentials USING btree (credential_id);


--
-- Name: webauthn_credentials_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_credentials_user_id_idx ON auth.webauthn_credentials USING btree (user_id);


--
-- Name: ix_realtime_subscription_entity; Type: INDEX; Schema: realtime; Owner: -
--

CREATE INDEX ix_realtime_subscription_entity ON realtime.subscription USING btree (entity);


--
-- Name: messages_replay_index; Type: INDEX; Schema: realtime; Owner: -
--

CREATE INDEX messages_replay_index ON ONLY realtime.messages USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: subscription_subscription_id_entity_filters_hash_key; Type: INDEX; Schema: realtime; Owner: -
--

CREATE UNIQUE INDEX subscription_subscription_id_entity_filters_hash_key ON realtime.subscription USING btree (subscription_id, entity, realtime.filters_hash(filters), action_filter, COALESCE(selected_columns, '{}'::text[]));


--
-- Name: bname; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX bname ON storage.buckets USING btree (name);


--
-- Name: bucket_lifecycle_states_due_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX bucket_lifecycle_states_due_idx ON storage.bucket_lifecycle_states USING btree (next_run_at, bucket_id) WHERE (next_run_at IS NOT NULL);


--
-- Name: buckets_analytics_unique_name_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX buckets_analytics_unique_name_idx ON storage.buckets_analytics USING btree (name) WHERE (deleted_at IS NULL);


--
-- Name: idx_multipart_uploads_list; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_multipart_uploads_list ON storage.s3_multipart_uploads USING btree (bucket_id, key, created_at);


--
-- Name: idx_multipart_uploads_parts_upload_part; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_multipart_uploads_parts_upload_part ON storage.s3_multipart_uploads_parts USING btree (upload_id, part_number);


--
-- Name: idx_objects_bucket_id_name; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_bucket_id_name ON storage.objects USING btree (bucket_id, name COLLATE "C");


--
-- Name: idx_objects_bucket_id_name_lower; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_bucket_id_name_lower ON storage.objects USING btree (bucket_id, lower(name) COLLATE "C");


--
-- Name: idx_objects_current_version; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX idx_objects_current_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (archived_at IS NULL);


--
-- Name: idx_objects_delete_markers; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_delete_markers ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE is_delete_marker;


--
-- Name: idx_objects_null_version; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX idx_objects_null_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (NOT is_versioned);


--
-- Name: lifecycle_abandoned_artifacts_attempted_at_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX lifecycle_abandoned_artifacts_attempted_at_idx ON storage.lifecycle_abandoned_artifacts USING btree (attempted_at);


--
-- Name: name_prefix_search; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX name_prefix_search ON storage.objects USING btree (name text_pattern_ops);


--
-- Name: objects_archived_due_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX objects_archived_due_idx ON storage.objects USING btree (bucket_id, archived_at, name COLLATE "C") INCLUDE (id, version, is_delete_marker) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_archived_order_uq; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX objects_archived_order_uq ON storage.objects USING btree (bucket_id, name COLLATE "C", archived_at) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_bucket_id_name_version_key; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX objects_bucket_id_name_version_key ON storage.objects USING btree (bucket_id, name COLLATE "C", version) NULLS NOT DISTINCT;


--
-- Name: vector_indexes_name_bucket_id_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX vector_indexes_name_bucket_id_idx ON storage.vector_indexes USING btree (name, bucket_id);


--
-- Name: subscription tr_check_filters; Type: TRIGGER; Schema: realtime; Owner: -
--

CREATE TRIGGER tr_check_filters BEFORE INSERT OR UPDATE ON realtime.subscription FOR EACH ROW EXECUTE FUNCTION realtime.subscription_check_filters();


--
-- Name: buckets enforce_bucket_name_length_trigger; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER enforce_bucket_name_length_trigger BEFORE INSERT OR UPDATE OF name ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_name_length();


--
-- Name: buckets enforce_versioning_status_transition; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER enforce_versioning_status_transition BEFORE UPDATE OF versioning_status ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_versioning_status_transition();


--
-- Name: buckets protect_active_lifecycle_states; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_active_lifecycle_states BEFORE DELETE ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_active_lifecycle_states();


--
-- Name: buckets protect_bucket_control_insert; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_insert BEFORE INSERT ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns('service_role');


--
-- Name: buckets protect_bucket_control_update; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_update BEFORE UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns();


--
-- Name: buckets protect_bucket_control_update_role; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_update_role AFTER UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_lifecycle_service_role('service_role');


--
-- Name: buckets protect_buckets_delete; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_buckets_delete BEFORE DELETE ON storage.buckets FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects protect_objects_delete; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects update_objects_updated_at; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER update_objects_updated_at BEFORE UPDATE ON storage.objects FOR EACH ROW EXECUTE FUNCTION storage.update_updated_at_column();


--
-- Name: buckets wake_lifecycle_on_policy_write; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER wake_lifecycle_on_policy_write AFTER INSERT OR UPDATE OF lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: buckets wake_lifecycle_on_versioning_enable; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER wake_lifecycle_on_versioning_enable AFTER UPDATE OF versioning_status ON storage.buckets FOR EACH ROW WHEN ((new.lifecycle_configuration IS NOT NULL)) EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: identities identities_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: mfa_challenges mfa_challenges_auth_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_auth_factor_id_fkey FOREIGN KEY (factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_factors mfa_factors_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_fkey FOREIGN KEY (mfa_factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_codes mfa_recovery_codes_mfa_recovery_code_set_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_mfa_recovery_code_set_id_fkey FOREIGN KEY (mfa_recovery_code_set_id) REFERENCES auth.mfa_recovery_code_sets(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: one_time_tokens one_time_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: saml_providers saml_providers_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_flow_state_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_flow_state_id_fkey FOREIGN KEY (flow_state_id) REFERENCES auth.flow_state(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_tokens scim_tokens_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: sessions sessions_oauth_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_oauth_client_id_fkey FOREIGN KEY (oauth_client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: sessions sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: sso_domains sso_domains_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: webauthn_challenges webauthn_challenges_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: webauthn_credentials webauthn_credentials_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: admin_group_categories admin_group_categories_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_group_categories
    ADD CONSTRAINT admin_group_categories_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: chat_logs chat_logs_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_logs
    ADD CONSTRAINT chat_logs_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(auth_user_id) ON DELETE SET NULL;


--
-- Name: chat_logs chat_logs_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_logs
    ADD CONSTRAINT chat_logs_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: chat_reactions chat_reactions_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_reactions
    ADD CONSTRAINT chat_reactions_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chat_logs(id) ON DELETE CASCADE;


--
-- Name: chat_reactions chat_reactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_reactions
    ADD CONSTRAINT chat_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE;


--
-- Name: event_rsvps event_rsvps_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: event_rsvps event_rsvps_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_rsvps
    ADD CONSTRAINT event_rsvps_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE;


--
-- Name: events events_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: resources resources_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resources
    ADD CONSTRAINT resources_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: team_photos team_photos_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_photos
    ADD CONSTRAINT team_photos_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(auth_user_id) ON DELETE CASCADE;


--
-- Name: team_photos team_photos_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.team_photos
    ADD CONSTRAINT team_photos_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: users users_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE SET NULL;


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id) ON DELETE CASCADE;


--
-- Name: objects objects_bucketId_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT "objects_bucketId_fkey" FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_upload_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_upload_id_fkey FOREIGN KEY (upload_id) REFERENCES storage.s3_multipart_uploads(id) ON DELETE CASCADE;


--
-- Name: vector_indexes vector_indexes_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets_vectors(id);


--
-- Name: audit_log_entries; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.audit_log_entries ENABLE ROW LEVEL SECURITY;

--
-- Name: flow_state; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.flow_state ENABLE ROW LEVEL SECURITY;

--
-- Name: identities; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.identities ENABLE ROW LEVEL SECURITY;

--
-- Name: instances; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.instances ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_amr_claims; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_amr_claims ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_challenges; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_challenges ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_factors; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_factors ENABLE ROW LEVEL SECURITY;

--
-- Name: one_time_tokens; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.one_time_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: refresh_tokens; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.refresh_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_providers; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.saml_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_relay_states; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.saml_relay_states ENABLE ROW LEVEL SECURITY;

--
-- Name: schema_migrations; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.schema_migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: sessions; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_domains; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sso_domains ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_providers; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sso_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_group_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.admin_group_categories ENABLE ROW LEVEL SECURITY;

--
-- Name: admin_group_categories admin_group_categories_delete_for_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY admin_group_categories_delete_for_super_admin ON public.admin_group_categories FOR DELETE TO authenticated USING (public.is_super_admin());


--
-- Name: admin_group_categories admin_group_categories_insert_for_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY admin_group_categories_insert_for_super_admin ON public.admin_group_categories FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());


--
-- Name: admin_group_categories admin_group_categories_select_for_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY admin_group_categories_select_for_super_admin ON public.admin_group_categories FOR SELECT TO authenticated USING (public.is_super_admin());


--
-- Name: admin_group_categories admin_group_categories_update_for_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY admin_group_categories_update_for_super_admin ON public.admin_group_categories FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());


--
-- Name: chat_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_logs chat_logs_delete_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_logs_delete_for_owner_or_leader ON public.chat_logs FOR DELETE TO authenticated USING (((author_id = public.current_profile_id()) OR public.is_group_leader(group_id)));


--
-- Name: chat_logs chat_logs_insert_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_logs_insert_for_group ON public.chat_logs FOR INSERT TO authenticated WITH CHECK (((group_id = public.current_profile_group_id()) AND (author_id = public.current_profile_id())));


--
-- Name: chat_logs chat_logs_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_logs_select_for_group ON public.chat_logs FOR SELECT TO authenticated USING ((public.is_super_admin() OR (group_id = public.current_profile_group_id())));


--
-- Name: chat_logs chat_logs_update_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_logs_update_for_owner_or_leader ON public.chat_logs FOR UPDATE TO authenticated USING (((author_id = public.current_profile_id()) OR public.is_group_leader(group_id))) WITH CHECK (((author_id = public.current_profile_id()) OR public.is_group_leader(group_id)));


--
-- Name: chat_reactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_reactions ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_reactions chat_reactions_delete_own_for_visible_chats; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_reactions_delete_own_for_visible_chats ON public.chat_reactions FOR DELETE TO authenticated USING (((user_id = public.current_profile_id()) AND public.can_react_to_chat(chat_id)));


--
-- Name: chat_reactions chat_reactions_insert_for_visible_chats; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_reactions_insert_for_visible_chats ON public.chat_reactions FOR INSERT TO authenticated WITH CHECK (((user_id = public.current_profile_id()) AND public.can_react_to_chat(chat_id)));


--
-- Name: chat_reactions chat_reactions_select_for_visible_chats; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY chat_reactions_select_for_visible_chats ON public.chat_reactions FOR SELECT TO authenticated USING (public.can_react_to_chat(chat_id));


--
-- Name: event_rsvps; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;

--
-- Name: event_rsvps event_rsvps_delete_for_member; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_rsvps_delete_for_member ON public.event_rsvps FOR DELETE TO authenticated USING ((user_id = public.current_profile_id()));


--
-- Name: event_rsvps event_rsvps_insert_for_member; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_rsvps_insert_for_member ON public.event_rsvps FOR INSERT TO authenticated WITH CHECK (((user_id = public.current_profile_id()) AND (EXISTS ( SELECT 1
   FROM public.events
  WHERE ((events.id = event_rsvps.event_id) AND (events.group_id = public.current_profile_group_id()))))));


--
-- Name: event_rsvps event_rsvps_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_rsvps_select_for_group ON public.event_rsvps FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.events
  WHERE ((events.id = event_rsvps.event_id) AND (public.is_super_admin() OR (events.group_id = public.current_profile_group_id()))))));


--
-- Name: event_rsvps event_rsvps_update_for_member; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_rsvps_update_for_member ON public.event_rsvps FOR UPDATE TO authenticated USING ((user_id = public.current_profile_id())) WITH CHECK ((user_id = public.current_profile_id()));


--
-- Name: events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

--
-- Name: events events_delete_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_delete_for_leader ON public.events FOR DELETE TO authenticated USING (public.is_group_leader(group_id));


--
-- Name: events events_insert_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_insert_for_leader ON public.events FOR INSERT TO authenticated WITH CHECK (public.is_group_leader(group_id));


--
-- Name: events events_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_select_for_group ON public.events FOR SELECT TO authenticated USING ((public.is_super_admin() OR (group_id = public.current_profile_group_id())));


--
-- Name: events events_update_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_update_for_leader ON public.events FOR UPDATE TO authenticated USING (public.is_group_leader(group_id)) WITH CHECK (public.is_group_leader(group_id));


--
-- Name: groups; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

--
-- Name: groups groups_delete_for_super_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY groups_delete_for_super_admin ON public.groups FOR DELETE TO authenticated USING (public.is_super_admin());


--
-- Name: groups groups_insert_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY groups_insert_for_leader ON public.groups FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());


--
-- Name: groups groups_select_for_member; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY groups_select_for_member ON public.groups FOR SELECT TO authenticated USING ((public.is_super_admin() OR (id = public.current_profile_group_id())));


--
-- Name: groups groups_update_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY groups_update_for_leader ON public.groups FOR UPDATE TO authenticated USING (public.is_group_leader(id)) WITH CHECK (public.is_group_leader(id));


--
-- Name: resources; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

--
-- Name: resources resources_delete_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY resources_delete_for_leader ON public.resources FOR DELETE TO authenticated USING (public.is_group_leader(group_id));


--
-- Name: resources resources_insert_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY resources_insert_for_leader ON public.resources FOR INSERT TO authenticated WITH CHECK (public.is_group_leader(group_id));


--
-- Name: resources resources_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY resources_select_for_group ON public.resources FOR SELECT TO authenticated USING ((public.is_super_admin() OR (group_id = public.current_profile_group_id())));


--
-- Name: resources resources_update_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY resources_update_for_leader ON public.resources FOR UPDATE TO authenticated USING (public.is_group_leader(group_id)) WITH CHECK (public.is_group_leader(group_id));


--
-- Name: team_photos; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.team_photos ENABLE ROW LEVEL SECURITY;

--
-- Name: team_photos team_photos_delete_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY team_photos_delete_for_owner_or_leader ON public.team_photos FOR DELETE TO authenticated USING ((public.is_group_leader(group_id) OR (author_id = public.current_profile_id())));


--
-- Name: team_photos team_photos_insert_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY team_photos_insert_for_owner_or_leader ON public.team_photos FOR INSERT TO authenticated WITH CHECK (((public.is_group_leader(group_id) OR (group_id = public.current_profile_group_id())) AND (public.is_group_leader(group_id) OR (author_id = public.current_profile_id()))));


--
-- Name: team_photos team_photos_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY team_photos_select_for_group ON public.team_photos FOR SELECT TO authenticated USING ((public.is_super_admin() OR (group_id = public.current_profile_group_id())));


--
-- Name: team_photos team_photos_update_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY team_photos_update_for_owner_or_leader ON public.team_photos FOR UPDATE TO authenticated USING ((public.is_group_leader(group_id) OR (author_id = public.current_profile_id()))) WITH CHECK ((public.is_group_leader(group_id) OR (author_id = public.current_profile_id())));


--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- Name: users users_delete_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_delete_for_leader ON public.users FOR DELETE TO authenticated USING (public.is_group_leader(group_id));


--
-- Name: users users_insert_for_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_insert_for_leader ON public.users FOR INSERT TO authenticated WITH CHECK (public.is_group_leader(group_id));


--
-- Name: users users_select_for_group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_select_for_group ON public.users FOR SELECT TO authenticated USING (((auth_user_id = public.current_profile_id()) OR public.is_group_leader(group_id) OR ((group_id IS NOT NULL) AND (group_id = public.current_profile_group_id()))));


--
-- Name: users users_select_own_profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_select_own_profile ON public.users FOR SELECT TO authenticated USING (((auth_user_id = (auth.uid())::text) OR (lower(email) = lower((auth.jwt() ->> 'email'::text)))));


--
-- Name: users users_update_for_owner_or_leader; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_update_for_owner_or_leader ON public.users FOR UPDATE TO authenticated USING (((auth_user_id = public.current_profile_id()) OR public.is_group_leader(group_id))) WITH CHECK ((public.is_super_admin() OR ((auth_user_id = public.current_profile_id()) AND (NOT (group_id IS DISTINCT FROM public.current_profile_group_id())) AND (NOT (role IS DISTINCT FROM public.current_profile_role()))) OR public.is_group_leader(group_id)));


--
-- Name: users users_update_own_profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY users_update_own_profile ON public.users FOR UPDATE TO authenticated USING (((auth_user_id = (auth.uid())::text) OR (lower(email) = lower((auth.jwt() ->> 'email'::text))))) WITH CHECK (((auth_user_id = (auth.uid())::text) OR (lower(email) = lower((auth.jwt() ->> 'email'::text)))));


--
-- Name: messages; Type: ROW SECURITY; Schema: realtime; Owner: -
--

ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

--
-- Name: objects Authenticated upload for chat_photos; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "Authenticated upload for chat_photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK ((bucket_id = 'chat_photos'::text));


--
-- Name: objects Authenticated upload for team_photos; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "Authenticated upload for team_photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK ((bucket_id = 'team_photos'::text));


--
-- Name: objects Public storage read for chat_photos; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "Public storage read for chat_photos" ON storage.objects FOR SELECT USING ((bucket_id = 'chat_photos'::text));


--
-- Name: objects Public storage read for team_photos; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "Public storage read for team_photos" ON storage.objects FOR SELECT USING ((bucket_id = 'team_photos'::text));


--
-- Name: bucket_lifecycle_states; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.bucket_lifecycle_states ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_analytics; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets_analytics ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_vectors; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets_vectors ENABLE ROW LEVEL SECURITY;

--
-- Name: lifecycle_abandoned_artifacts; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.lifecycle_abandoned_artifacts ENABLE ROW LEVEL SECURITY;

--
-- Name: migrations; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: objects; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

--
-- Name: s3_multipart_uploads; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.s3_multipart_uploads ENABLE ROW LEVEL SECURITY;

--
-- Name: s3_multipart_uploads_parts; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.s3_multipart_uploads_parts ENABLE ROW LEVEL SECURITY;

--
-- Name: vector_indexes; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.vector_indexes ENABLE ROW LEVEL SECURITY;

--
-- Name: supabase_realtime; Type: PUBLICATION; Schema: -; Owner: -
--

CREATE PUBLICATION supabase_realtime WITH (publish = 'insert, update, delete, truncate');


--
-- Name: issue_graphql_placeholder; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER issue_graphql_placeholder ON sql_drop
         WHEN TAG IN ('DROP EXTENSION')
   EXECUTE FUNCTION extensions.set_graphql_placeholder();


--
-- Name: issue_pg_cron_access; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER issue_pg_cron_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_cron_access();


--
-- Name: issue_pg_graphql_access; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER issue_pg_graphql_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_graphql_access();


--
-- Name: issue_pg_net_access; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER issue_pg_net_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_net_access();


--
-- Name: pgrst_ddl_watch; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER pgrst_ddl_watch ON ddl_command_end
   EXECUTE FUNCTION extensions.pgrst_ddl_watch();


--
-- Name: pgrst_drop_watch; Type: EVENT TRIGGER; Schema: -; Owner: -
--

CREATE EVENT TRIGGER pgrst_drop_watch ON sql_drop
   EXECUTE FUNCTION extensions.pgrst_drop_watch();


--
-- PostgreSQL database dump complete
--

\unrestrict 7pLXXi5VFdgptbWABWTfA2GTye9LJC4EGIJQXXzwlocTVAdkJkmPqiL1T5Mg5ch

