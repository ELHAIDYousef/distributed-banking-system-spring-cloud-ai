import { Customer } from './customer.model';

export interface Account {
  accountId: string;
  balance: number;
  createdAt: string;
  currency: string;
  type: string;
  customerId: number;
  customer?: Customer;
}
