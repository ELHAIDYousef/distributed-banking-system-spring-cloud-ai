package ma.enset.customerservice.web;

import lombok.RequiredArgsConstructor;
import ma.enset.customerservice.config.CustomerConfigParams;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 *
 * @author Yousef ELHAID
 */
@RestController
@RequiredArgsConstructor
public class CustomerConfigController {

    private final CustomerConfigParams customerConfigParams;

    @GetMapping("/customerConfig")
    public CustomerConfigParams customerConfig() {
        return customerConfigParams;
    }
}
