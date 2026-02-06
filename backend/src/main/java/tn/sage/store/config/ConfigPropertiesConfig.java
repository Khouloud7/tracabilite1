package tn.sage.store.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties({BatchSageProperties.class, JwtProperties.class})
public class ConfigPropertiesConfig {}
