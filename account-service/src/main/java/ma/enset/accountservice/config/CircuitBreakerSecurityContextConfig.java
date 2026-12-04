package ma.enset.accountservice.config;

import org.springframework.cloud.client.circuitbreaker.Customizer;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.concurrent.DelegatingSecurityContextExecutorService;

import java.util.concurrent.Executors;

/**
 *
 * @author Yousef ELHAID
 */
@Configuration
public class CircuitBreakerSecurityContextConfig {

    @Bean
    Customizer<Resilience4JCircuitBreakerFactory> securityContextExecutorCustomizer() {
        return factory -> {
            factory.configureExecutorService(
                    new DelegatingSecurityContextExecutorService(Executors.newCachedThreadPool()));
            factory.configureGroupExecutorService(
                    group -> new DelegatingSecurityContextExecutorService(Executors.newCachedThreadPool()));
        };
    }
}
