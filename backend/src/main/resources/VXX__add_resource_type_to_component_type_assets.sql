ALTER TABLE component_type_assets
    ADD COLUMN resource_type VARCHAR(20) NOT NULL DEFAULT 'raw';
