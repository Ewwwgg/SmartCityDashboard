import { Router } from 'express';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const ROLE = ['Admin', 'Operator', 'Viewer'];
const KEY = 'smartcity_session';
const LIFE = 8 * 60 * 60;
const digest = token => createHash('sha256').update(token).digest('hex');
const publicUser = user => ({ id: Number(user.id), email: user.email, role: user.role });
const safe = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const validEmail = email => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPassword = password => typeof password === 'string' && password.length >= 12 && Buffer.byteLength(password) <= 128;
const options = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
async function hashPassword(password) {
  const salt = randomBytes(16);
  return [salt.toString('hex'), (await derive(password, salt, 64, options)).toString('hex')].join(':');
}
async function matches(password, hash) {
  const [salt, expected] = hash.split(':').map(value => Buffer.from(value, 'hex'));
  return timingSafeEqual(await derive(password, salt, 64, options), expected);
}

export async function initializeAdmin(pool, env = process.env) {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !validEmail(email) || !validPassword(password)) throw Error('Параметри ADMIN_EMAIL / ADMIN_PASSWORD некоректні.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM RoleMutationLock WHERE id=1 FOR UPDATE');
    const [admins] = await connection.execute("SELECT id FROM Users WHERE role='Admin' LIMIT 1");
    if (!admins.length) {
      const [existing] = await connection.execute('SELECT id FROM Users WHERE email=?', [email]);
      if (existing.length) throw Error('Для першого адміністратора потрібна ще не зареєстрована пошта.');
      await connection.execute("INSERT INTO Users(email,passwordHash,role) VALUES(?,?,'Admin')", [email, await hashPassword(password)]);
    }
    await connection.commit();
  } catch (err) { await connection.rollback(); throw err; }
  finally { connection.release(); }
}

export async function createAccounts(pool, { secure = false } = {}) {
  const authRouter = Router();
  const adminRouter = Router();
  const dummy = await hashPassword(randomBytes(24).toString('hex'));
  const limited = new Map();
  const cookies = { httpOnly: true, sameSite: 'strict', secure, path: '/' };
  function rateLimit(req, res, next) {
    const now = Date.now();
    for (const [ip, value] of limited) if (value.end <= now) limited.delete(ip);
    const ip = req.ip;
    if (limited.size >= 10000 && !limited.has(ip)) return res.status(429).json({error: 'Забагато запитів. Спробуйте пізніше.'});
    const info = limited.get(ip) ?? {count:0,end:now+60000};
    limited.set(ip,info);
    if (++info.count > 12) return res.status(429).json({error:'Забагато спроб. Спробуйте за хвилину.'});
    next();
  }
  const readCookie = req => {
    const cookie = req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith(KEY+'='));
    const token = cookie?.slice(KEY.length+1);
    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
  };
  const authenticate = safe(async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const token = readCookie(req);
    if (!token) return res.status(401).json({error:'Увійдіть до системи.'});
    const [rows] = await pool.execute('SELECT u.id,u.email,u.role FROM Sessions s JOIN Users u ON u.id=s.userId WHERE s.tokenHash=? AND s.expiresAt > UTC_TIMESTAMP()', [digest(token)]);
    if (!rows.length) return res.status(401).json({error:'Сесію завершено. Увійдіть ще раз.'});
    req.account=publicUser(rows[0]);
    next();
  });
  const requireRoles = (...roles) => (req,res,next) => roles.includes(req.account?.role) ? next() : res.status(403).json({error:'Недостатньо прав.'});
  const requireAdmin=requireRoles('Admin');
  async function newSession(req,res,id) {
    await pool.execute('DELETE FROM Sessions WHERE expiresAt <= UTC_TIMESTAMP()');
    const previous=readCookie(req);
    if(previous) await pool.execute('DELETE FROM Sessions WHERE tokenHash=?',[digest(previous)]);
    const token = randomBytes(32).toString('base64url');
    await pool.execute('INSERT INTO Sessions(tokenHash,userId,expiresAt) VALUES(?,?,TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP()))',[digest(token),id,LIFE]);
    res.cookie(KEY,token,{...cookies,maxAge:LIFE*1000});
  }

  authRouter.use((req,res,next) => {res.set('Cache-Control','no-store'); next();});
  authRouter.get('/me',authenticate,(req,res)=>res.json(req.account));
  authRouter.post('/register',rateLimit,safe(async(req,res)=>{
    const {email: input, password} = req.body ?? {};
    const email = typeof input === 'string' ? input.trim().toLowerCase() : '';
    if(!validEmail(email)||!validPassword(password)) return res.status(400).json({error:'Вкажіть коректну пошту і пароль від 12 символів (до 128 байтів).'});
    try {
      const [row] = await pool.execute("INSERT INTO Users(email,passwordHash,role) VALUES(?,?,'Viewer')",[email,await hashPassword(password)]);
      await newSession(req,res,row.insertId);
      res.status(201).json(publicUser({id:row.insertId,email,role:'Viewer'}));
    } catch (error) {
      if(error.code==='ER_DUP_ENTRY') return res.status(409).json({error:'Ця адреса вже зареєстрована.'});
      throw error;
    }
  }));
  authRouter.post('/login',rateLimit,safe(async(req,res)=>{
    const {email:input,password}=req.body??{};
    const email=typeof input==='string'?input.trim().toLowerCase():'';
    if(!validEmail(email)||!validPassword(password)) return res.status(401).json({error:'Невірна пошта або пароль.'});
    const [rows]=await pool.execute('SELECT id,email,role,passwordHash FROM Users WHERE email=?',[email]);
    const user=rows[0];
    if(!(await matches(password,user?.passwordHash??dummy))||!user) return res.status(401).json({error:'Невірна пошта або пароль.'});
    await newSession(req,res,user.id);
    res.json(publicUser(user));
  }));
  authRouter.post('/logout',safe(async(req,res)=>{
    const token=readCookie(req);
    if(token) await pool.execute('DELETE FROM Sessions WHERE tokenHash=?',[digest(token)]);
    res.clearCookie(KEY,cookies).status(204).end();
  }));
  adminRouter.use(authenticate,requireAdmin);
  adminRouter.get('/',safe(async(req,res)=>{
    const [users]=await pool.execute('SELECT id,email,role FROM Users ORDER BY id DESC LIMIT 200');
    res.json(users.map(publicUser));
  }));
  adminRouter.patch('/:id/role',safe(async(req,res)=>{
    const id=Number(req.params.id), role=req.body?.role;
    if(!/^[1-9]\d*$/.test(req.params.id)||!Number.isSafeInteger(id)||!ROLE.includes(role)) return res.status(400).json({error:'Некоректний користувач або роль.'});
    if(id===req.account.id) return res.status(409).json({error:'Не можна змінювати власну роль.'});
    const cx=await pool.getConnection();
    try {
      await cx.beginTransaction();
      await cx.execute('SELECT id FROM RoleMutationLock WHERE id=1 FOR UPDATE');
      const [caller]=await cx.execute('SELECT role FROM Users WHERE id=? FOR UPDATE',[req.account.id]);
      if(caller[0]?.role!=='Admin'){await cx.rollback();return res.status(403).json({error:'Недостатньо прав.'});}
      const [users]=await cx.execute('SELECT id,email,role FROM Users WHERE id=? FOR UPDATE',[id]);
      if(!users.length){await cx.rollback();return res.status(404).json({error:'Користувача не знайдено.'});}
      await cx.execute('UPDATE Users SET role=? WHERE id=?',[role,id]);
      await cx.commit();
      res.json(publicUser({...users[0],role}));
    }catch(error){await cx.rollback();throw error;}
    finally{cx.release();}
  }));
  return {authRouter,adminRouter,authenticate,requireCreateOrUpdate:requireRoles('Admin','Operator'),requireDelete:requireAdmin};
}
