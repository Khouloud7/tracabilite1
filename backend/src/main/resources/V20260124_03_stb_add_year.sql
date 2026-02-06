-- 1) agrandir la colonne day_code dans stb_counters
alter table stb_counters alter column day_code type varchar(6);

-- 2) agrandir la colonne day_code dans batch_consumptions
alter table batch_consumptions alter column day_code type varchar(6);
create table if not exists batch_consumptions (
                                                  id bigserial primary key,
                                                  stb_code varchar(32) not null unique,               -- STB240126-001
    day_code varchar(6) not null,                       -- ✅ 240126
    seq integer not null,                               -- 1..n
    component_type_part_number varchar(80) not null,
    component_type_code varchar(20) not null,           -- CC/SC/FF...
    project varchar(120),
    created_at timestamptz not null,
    created_by_id bigint not null references users(id)
    );

create index if not exists idx_bc_day on batch_consumptions(day_code);
create index if not exists idx_bc_ct  on batch_consumptions(component_type_part_number);

create table if not exists batch_consumption_lines (
                                                       id bigserial primary key,
                                                       batch_consumption_id bigint not null references batch_consumptions(id) on delete cascade,
    trace_log_id bigint not null references traceability_logs(id),
    stock_item_id bigint not null references stock_items(id),

    part_number varchar(80) not null,
    batch_sage text,
    serial_number text,

    qty_consumed double precision not null,
    remaining_after double precision not null
    );

create index if not exists idx_bcl_bc on batch_consumption_lines(batch_consumption_id);

create table if not exists stb_counters (
                                            day_code varchar(6) primary key,                    -- ✅ 240126
    last_seq integer not null
    );
