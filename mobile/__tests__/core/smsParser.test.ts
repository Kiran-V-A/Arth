import { parseBankSms } from '@/src/core/smsParser';

describe('parseBankSms (Indian bank & UPI formats)', () => {
  it('1. HDFC Bank debit SMS', () => {
    const res = parseBankSms(
      'Rs.450.00 debited from A/c XX1234 on 01-12-26 to VPA hppetrol@okhdfcbank (UPI Ref 6335123456).',
    );
    expect(res).not.toBeNull();
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(45_000);
    expect(res?.bankOrApp).toBe('HDFC Bank');
    expect(res?.category).toBe('fuel');
    expect(res?.paymentMode).toBe('upi');
  });

  it('2. HDFC Bank credit SMS (Swiggy payout)', () => {
    const res = parseBankSms(
      'HDFC Bank: Rs 1,250.00 credited to A/c XX1234 from Swiggy Bundl Tech on 01-12-26.',
    );
    expect(res?.type).toBe('income');
    expect(res?.amountPaise).toBe(125_000);
    expect(res?.category).toBe('delivery_payout');
  });

  it('3. SBI UPI debit SMS', () => {
    const res = parseBankSms(
      'Dear UPI user A/C X5678 debited by 180.0 on date 01Dec26 trf to SHRI SAI PETROL Refno 433123456789 -SBI',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(18_000);
    expect(res?.bankOrApp).toBe('SBI');
    expect(res?.category).toBe('fuel');
  });

  it('4. SBI credit SMS', () => {
    const res = parseBankSms(
      'Your A/c X5678 is credited by Rs.950.00 on 01Dec26 by transfer from Zomato Ltd -SBI',
    );
    expect(res?.type).toBe('income');
    expect(res?.amountPaise).toBe(95_000);
    expect(res?.category).toBe('delivery_payout');
  });

  it('5. ICICI Bank debit SMS', () => {
    const res = parseBankSms(
      'ICICI Bank Acct XX901 debited for Rs 3800.00 on 01-Dec-26; Bajaj Finserv EMI credited. UPI:6335001122.',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(380_000);
    expect(res?.bankOrApp).toBe('ICICI Bank');
    expect(res?.category).toBe('emi');
  });

  it('6. Axis Bank rent debit SMS', () => {
    const res = parseBankSms(
      'INR 5500.00 debited from A/c no. XX4321 on 01-12-2026 via UPI to Landlord Rent. Axis Bank.',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(550_000);
    expect(res?.bankOrApp).toBe('Axis Bank');
    expect(res?.category).toBe('rent');
  });

  it('7. PhonePe payment SMS', () => {
    const res = parseBankSms(
      'Paid Rs 150 to Udupi Darshini Hotel via PhonePe UPI. Ref 9988776655.',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(15_000);
    expect(res?.bankOrApp).toBe('PhonePe');
    expect(res?.category).toBe('food');
  });

  it('8. Google Pay (GPay) SMS with ₹ symbol', () => {
    const res = parseBankSms(
      'You paid ₹250 to KR Market Flower Wholesale on Google Pay. UPI Ref 1122334455.',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(25_000);
    expect(res?.bankOrApp).toBe('Google Pay');
    expect(res?.category).toBe('stock');
  });

  it('9. Paytm received SMS', () => {
    const res = parseBankSms('Rs. 850.00 received from Customer UPI on Paytm Wallet.');
    expect(res?.type).toBe('income');
    expect(res?.amountPaise).toBe(85_000);
    expect(res?.bankOrApp).toBe('Paytm');
  });

  it('10. Kotak Bank utility debit SMS', () => {
    const res = parseBankSms(
      'Sent Rs.620.00 from Kotak Bank AC X8899 to BESCOM Electricity via UPI.',
    );
    expect(res?.type).toBe('expense');
    expect(res?.amountPaise).toBe(62_000);
    expect(res?.bankOrApp).toBe('Kotak Bank');
    expect(res?.category).toBe('utilities');
  });

  it('ignores OTPs and promotional SMS', () => {
    expect(
      parseBankSms('Your OTP for HDFC Bank txn of Rs. 500 is 482910. Do not share with anyone.'),
    ).toBeNull();
    expect(
      parseBankSms('Congratulations! Pre-approved loan of Rs 50,000 waiting. Apply now!'),
    ).toBeNull();
    expect(parseBankSms('Hello friend, call me back')).toBeNull();
  });
});
