package tn.sage.store.repositories;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class BatchSageSequenceRepository {
    private final JdbcTemplate jdbcTemplate;

    public BatchSageSequenceRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public long nextVal() {
        Long v = jdbcTemplate.queryForObject("select nextval('batch_sage_seq')", Long.class);
        return v == null ? 0L : v;
    }
}
