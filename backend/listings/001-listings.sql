-- PostgreSQL migration. Run under a migration role, not from the browser.
-- app.user_id and app.role MUST be set transaction-locally by trusted middleware
-- after verifying the real account session. Never expose arbitrary SQL to clients.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE hk_listing (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL,
 type text NOT NULL CHECK(type IN ('venue','property','car-hire')),
 status text NOT NULL DEFAULT 'Draft' CHECK(status IN ('Draft','Pending review','Live','Rejected','Paused')),
 fields jsonb NOT NULL DEFAULT '{}', step smallint NOT NULL DEFAULT 0 CHECK(step BETWEEN 0 AND 6),
 original_currency char(3), original_amount numeric(20,4) CHECK(original_amount>=0),
 country char(2), rights_confirmed boolean NOT NULL DEFAULT false,
 consent_version text, consent_at timestamptz, public_snapshot jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE hk_vehicle(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,fields jsonb NOT NULL DEFAULT '{}',insurance_expiry date,paused boolean NOT NULL DEFAULT false);
CREATE TABLE hk_media(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,vehicle_id uuid REFERENCES hk_vehicle ON DELETE CASCADE,
 type text NOT NULL CHECK(type IN ('photo','video')),status text NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','processing','ready','failed')),
 object_key text UNIQUE NOT NULL,public_url text,thumbnail_url text,sort_order integer NOT NULL DEFAULT 0,cover boolean NOT NULL DEFAULT false,caption text,alt_text text,category text,
 byte_size bigint NOT NULL CHECK(byte_size>0 AND ((type='photo' AND byte_size<=10485760) OR (type='video' AND byte_size<=209715200))),duration_seconds numeric CHECK(duration_seconds>0 AND duration_seconds<=120),sha256 text,created_at timestamptz NOT NULL DEFAULT now(),CHECK(NOT cover OR type='photo'));
CREATE UNIQUE INDEX hk_cover_per_vehicle ON hk_media(listing_id,COALESCE(vehicle_id,'00000000-0000-0000-0000-000000000000'::uuid)) WHERE cover;
CREATE TABLE hk_document(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,vehicle_id uuid REFERENCES hk_vehicle ON DELETE CASCADE,object_key text UNIQUE NOT NULL,kind text NOT NULL,status text NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','processing','ready','failed')),expiry date,created_at timestamptz DEFAULT now());
CREATE TABLE hk_availability_block(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,vehicle_id uuid REFERENCES hk_vehicle ON DELETE CASCADE,start_date date NOT NULL,end_date date NOT NULL CHECK(end_date>=start_date));
CREATE TABLE hk_review(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,reviewer_id uuid NOT NULL,action text NOT NULL CHECK(action IN ('approve','reject','request-changes','pause')),reason text,created_at timestamptz NOT NULL DEFAULT now(),CHECK(action='approve' OR length(trim(reason))>0));
CREATE TABLE hk_upload(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),listing_id uuid NOT NULL REFERENCES hk_listing ON DELETE CASCADE,owner_id uuid NOT NULL,storage_key text NOT NULL UNIQUE,storage_upload_id text NOT NULL,private boolean NOT NULL,byte_size bigint NOT NULL CHECK(byte_size BETWEEN 1 AND 209715200),content_type text NOT NULL,part_size integer NOT NULL CHECK(part_size>=5242880),parts jsonb NOT NULL DEFAULT '[]',status text NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','processing','ready','failed','aborted')),expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days');
CREATE INDEX hk_listing_owner ON hk_listing(owner_id,status); CREATE INDEX hk_listing_market ON hk_listing(country,type,status); CREATE INDEX hk_media_listing ON hk_media(listing_id); CREATE INDEX hk_upload_expiry ON hk_upload(expires_at);
-- No direct public reads of raw provider fields. Publish a sanitised snapshot via API.
CREATE FUNCTION hk_actor() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('app.user_id',true),'')::uuid $$;
CREATE FUNCTION hk_reviewer() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT COALESCE(current_setting('app.role',true),'') IN ('admin','moderator') $$;
ALTER TABLE hk_listing ENABLE ROW LEVEL SECURITY;
ALTER TABLE hk_listing FORCE ROW LEVEL SECURITY;
CREATE POLICY hk_listing_read ON hk_listing FOR SELECT USING(owner_id=hk_actor() OR hk_reviewer());
CREATE POLICY hk_listing_create ON hk_listing FOR INSERT WITH CHECK(owner_id=hk_actor() AND status='Draft' AND public_snapshot IS NULL);
-- No direct UPDATE/DELETE policies for the client role: guarded API procedures must
-- enforce status transitions, field allowlists, ownership, media readiness and audit.
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['hk_vehicle','hk_media','hk_document','hk_availability_block','hk_review','hk_upload'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t); EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY hk_read ON %I FOR SELECT USING (EXISTS (SELECT 1 FROM hk_listing l WHERE l.id=listing_id AND (l.owner_id=hk_actor() OR hk_reviewer())))',t);
 END LOOP; END $$;
-- Keep workers/admin API under distinct least-privilege roles and explicit grants.
-- Public endpoint must not return owner_id, documents, plates, private keys, exact
-- addresses marked hidden, or unmoderated media. Application roles are not granted here.
REVOKE ALL ON hk_listing,hk_vehicle,hk_media,hk_document,hk_availability_block,hk_review,hk_upload FROM PUBLIC;
COMMIT;
