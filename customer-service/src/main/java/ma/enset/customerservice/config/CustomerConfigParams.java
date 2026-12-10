package ma.enset.customerservice.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 *
 * @author Yousef ELHAID
 */
@Data
@ConfigurationProperties(prefix = "customer.config")
public class CustomerConfigParams {
    private String welcomeMessage = "Welcome";
    private int maxPageSize = 50;
    private boolean registrationOpen = true;
}
