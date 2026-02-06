package tn.sage.store.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "store.batchsage")
public class BatchSageProperties {
    private String prefix = "REC";
    private int digits = 6; // ex: 000001
}
