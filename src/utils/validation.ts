export function validateRequestBody(body: any) {
  const { channel, destination, message, templateId, callingSource } = body || {};
  if (!channel || (channel !== 'email' && channel !== 'sms')) throw { status: 400, message: 'invalid channel' };
  if (!destination) throw { status: 400, message: 'destination required' };
  if (!callingSource) throw { status: 400, message: 'callingSource required' };
  if (!message && !templateId) throw { status: 400, message: 'message or templateId required' };
  // length checks
  if (typeof body.message === 'string' && body.message.length > 4000) throw { status: 400, message: 'message too long' };
  // basic destination validation
  if (channel === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destination)) throw { status: 400, message: 'invalid email' };
  if (channel === 'sms' && !/^\+?[1-9]\d{7,14}$/.test(destination)) throw { status: 400, message: 'invalid phone (E.164)' };
}

export function maskDestination(dest: string, channel: string) {
  if (channel === 'email') {
    const parts = dest.split('@');
    const name = parts[0];
    if (!name) return dest; // fallback if no @ found
    const maskedName = name.length <= 2 ? name[0] + '*' : name[0] + '*'.repeat(Math.min(3, name.length - 1));
    return maskedName + '@' + parts[1];
  }
  return dest.replace(/.(?=.{4})/g, '*');
}

