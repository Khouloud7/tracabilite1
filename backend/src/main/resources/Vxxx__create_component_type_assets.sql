create table if not exists component_type_assets (
                                                     id bigserial primary key,

                                                     component_type_part_number varchar(80) not null,
    constraint fk_ct_asset_component_type
    foreign key (component_type_part_number)
    references component_types(part_number)
    on delete cascade,

    original_name varchar(300) not null,
    content_type varchar(120),
    size_bytes bigint,
    ext varchar(20),

    url varchar(800) not null,
    public_id varchar(500) not null,

    created_at timestamptz not null default now()
    );

create index if not exists idx_ct_assets_part_number
    on component_type_assets(component_type_part_number);
