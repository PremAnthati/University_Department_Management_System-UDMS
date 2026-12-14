const { createHash, randomBytes } = require('node:crypto');

const lifetime = 8 * 60 * 60 * 1000;
const digest = (value) => createHash('sha256').update(value).digest('hex');

function createSessions(role, getAccountModel, isEligible) {
  const cookieName = () => `${process.env.NODE_ENV === 'production' ? '__Host-' : ''}udms_${role}`;
  const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });

  function model() {
    const { db } = getAccountModel();
    if (!db.models.UdmsSession) {
      const schema = new db.base.Schema({
        _id: String,
        accountId: { type: db.base.Schema.Types.ObjectId, required: true },
        role: { type: String, required: true },
        accountVersion: { type: Number, default: 0 },
        passwordDigest: { type: String, required: true },
        expiresAt: { type: Date, required: true, expires: 0 },
      }, { versionKey: false });
      db.model('UdmsSession', schema);
    }
    return db.models.UdmsSession;
  }

  function sessionId(headers) {
    const prefix = `${cookieName()}=`;
    const value = headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(prefix))?.slice(prefix.length);
    return value && /^[a-f0-9]{64}$/.test(value) ? digest(value) : null;
  }

  async function resolve(headers) {
    const id = sessionId(headers);
    if (!id) return null;
    const session = await model().findOne({ _id: id, role, expiresAt: { $gt: new Date() } }).lean();
    if (!session) return null;
    const account = await getAccountModel().findById(session.accountId);
    if (!account || !isEligible(account) || (account.sessionVersion ?? 0) !== (session.accountVersion ?? 0) ||
        digest(account.password) !== session.passwordDigest) return null;
    return { account, expiresAt: session.expiresAt };
  }

  async function revoke(req) {
    const id = sessionId(req.headers);
    if (id) await model().deleteOne({ _id: id, role });
  }

  async function start(req, res, account) {
    await revoke(req);
    const token = randomBytes(32).toString('hex');
    await model().create({
      _id: digest(token),
      accountId: account._id,
      role,
      accountVersion: account.sessionVersion ?? 0,
      passwordDigest: digest(account.password),
      expiresAt: new Date(Date.now() + lifetime),
    });
    res.cookie(cookieName(), token, { ...cookieOptions(), maxAge: lifetime });
  }

  async function logout(req, res, next) {
    try {
      await revoke(req);
      res.clearCookie(cookieName(), cookieOptions());
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  }

  async function auth(req, res, next) {
    if (req.user && req.userRole === role) return next();
    try {
      const session = await resolve(req.headers);
      if (!session) return res.status(401).json({ error: 'Please sign in.' });
      req.user = session.account;
      req.userRole = role;
      if (role === 'student') req.student = session.account;
      next();
    } catch (error) {
      next(error);
    }
  }

  return { auth, init: () => model().createIndexes(), resolve, start, logout };
}

module.exports = { createSessions };
