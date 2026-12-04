CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL DEFAULT 'User',
    daily_calorie_goal INTEGER NOT NULL DEFAULT 2100 CHECK (daily_calorie_goal > 0),
    protein_goal_g INTEGER NOT NULL DEFAULT 130 CHECK (protein_goal_g >= 0),
    carbs_goal_g INTEGER NOT NULL DEFAULT 220 CHECK (carbs_goal_g >= 0),
    fat_goal_g INTEGER NOT NULL DEFAULT 65 CHECK (fat_goal_g >= 0),
    dietary_type TEXT NOT NULL DEFAULT 'vegetarian',
    allergies TEXT[] NOT NULL DEFAULT '{}',
    dpdp_consent_given BOOLEAN NOT NULL DEFAULT FALSE,
    dpdp_notice_version TEXT NOT NULL DEFAULT 'v1.0',
    consented_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consent_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    notice_version TEXT NOT NULL DEFAULT 'v1.0',
    purpose TEXT NOT NULL DEFAULT 'health_and_dietary_ai_processing',
    granted BOOLEAN NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meal_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    scan_mode TEXT NOT NULL CHECK (scan_mode IN ('nutrition', 'freshness', 'hygiene', 'label', 'voice')),
    meal_title TEXT NOT NULL,
    total_calories INTEGER NOT NULL DEFAULT 0 CHECK (total_calories >= 0),
    protein_g NUMERIC(6, 2) NOT NULL DEFAULT 0,
    carbs_g NUMERIC(6, 2) NOT NULL DEFAULT 0,
    fat_g NUMERIC(6, 2) NOT NULL DEFAULT 0,
    freshness_score INTEGER CHECK (freshness_score BETWEEN 0 AND 100),
    hygiene_grade TEXT CHECK (hygiene_grade IN ('A', 'B', 'C', 'D', 'F')),
    items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    image_url TEXT,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pantry_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_name TEXT NOT NULL,
    quantity_label TEXT NOT NULL DEFAULT '1 unit',
    freshness_score INTEGER NOT NULL DEFAULT 100 CHECK (freshness_score BETWEEN 0 AND 100),
    expires_on DATE,
    storage_tip TEXT,
    is_consumed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    prep_minutes INTEGER NOT NULL DEFAULT 15 CHECK (prep_minutes > 0),
    calories_per_serving INTEGER NOT NULL DEFAULT 0,
    ingredients_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    steps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scan_cache (
    image_hash TEXT PRIMARY KEY,
    scan_mode TEXT NOT NULL,
    response_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_provider_settings (
    id TEXT PRIMARY KEY CHECK (id = 'singleton'),
    encrypted_config TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meal_logs_user_date ON meal_logs(user_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_pantry_user_expiry ON pantry_items(user_id, is_consumed, expires_on ASC);
CREATE INDEX IF NOT EXISTS idx_recipes_user_created ON saved_recipes(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_consent_user_time ON consent_records(user_id, recorded_at DESC);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_provider_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_owner_policy ON profiles;
CREATE POLICY profiles_owner_policy ON profiles
    FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS meal_logs_owner_policy ON meal_logs;
CREATE POLICY meal_logs_owner_policy ON meal_logs
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS pantry_items_owner_policy ON pantry_items;
CREATE POLICY pantry_items_owner_policy ON pantry_items
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS saved_recipes_owner_policy ON saved_recipes;
CREATE POLICY saved_recipes_owner_policy ON saved_recipes
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS consent_records_owner_policy ON consent_records;
CREATE POLICY consent_records_owner_policy ON consent_records
    FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.profiles,
    public.consent_records,
    public.meal_logs,
    public.pantry_items,
    public.saved_recipes,
    public.scan_cache,
    public.ai_provider_settings
TO service_role;
