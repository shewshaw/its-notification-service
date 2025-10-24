export default class MockProvider {
  async sendEmail(dest: string, body: any) {
    // simulate by destination contents:
    if (dest.includes('transient')) throw { code: '500', message: 'simulated transient' };
    if (dest.includes('permanent')) return { success: false, code: '400', message: 'invalid recipient' };
    // success
    return { success: true, providerId: 'mock-email-123' };
  }

  async sendSms(dest: string, body: any) {
    if (dest.includes('transient')) throw { code: '500', message: 'simulated transient' };
    if (dest.includes('permanent')) return { success: false, code: '400', message: 'invalid recipient' };
    return { success: true, providerId: 'mock-sms-123' };
  }
}
