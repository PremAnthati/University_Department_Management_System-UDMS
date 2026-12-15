const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { io } = require('../../frontend/student-module/node_modules/socket.io-client');

const root = path.resolve(__dirname, '../..');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const password = 'UDMS-test-only-password';

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

async function eventually(check, ms = 12_000) {
  const until = Date.now() + ms;
  do {
    if (await Promise.resolve().then(check).catch(() => false)) return;
    await wait(150);
  } while (Date.now() < until);
  assert.fail('Expected service state did not become ready');
}

function launch(command, args, options) {
  const child = spawn(command, args, { ...options, stdio: ['ignore', 'ignore', 'pipe'] });
  const done = new Promise((resolve) => child.once('close', resolve));
  let errors = '';
  child.stderr.on('data', (chunk) => { errors += chunk; });
  child.on('error', (error) => { errors += error.message; });
  return { child, done, errors: () => errors };
}

test('UDMS gateway, admin and student security', { timeout: 65_000 }, async (t) => {
  const dbDir = await mkdtemp(path.join(os.tmpdir(), 'udms-security-'));
  const dbPort = await freePort();
  const mongo = launch('mongod', ['--dbpath', dbDir, '--port', String(dbPort), '--bind_ip', '127.0.0.1']);
  const uri = `mongodb://127.0.0.1:${dbPort}/udms_security_tests`;
  let stack;
  t.after(async () => {
    await mongoose.disconnect();
    if (stack) {
      stack.child.kill();
      await stack.done;
      if (stack.errors()) t.diagnostic(stack.errors());
    }
    mongo.child.kill();
    await mongo.done;
    if (mongo.errors()) t.diagnostic(mongo.errors());
    await rm(dbDir, { recursive: true, force: true });
  });
  await eventually(async () => {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 500 });
    return true;
  });
  const db = mongoose.connection.db;
  const hash = await bcrypt.hash(password, 10);
  const admin = { username: 'test-admin', email: 'admin@example.test', role: 'admin', password: hash };
  const student = {
    name: 'Test Student', email: 'student@example.test', studentId: 'TEST001', department: 'Computing',
    year: 1, semester: '1', role: 'student', status: 'approved', isActive: true, password: hash,
  };
  await db.collection('admins').insertOne(admin);
  await db.collection('students').insertMany([
    student,
    { ...student, _id: new mongoose.Types.ObjectId(), email: 'pending@example.test',
      studentId: 'TEST002', registration_id: 'legacy-existing', status: 'pending', isActive: false },
    { full_name: 'Imported Student', registration_id: 'legacy-import', email: 'imported@example.test' },
  ]);
  await db.collection('students').createIndex({ registration_id: 1 }, { unique: true });
  await db.collection('fees').insertMany([
    { student: student._id, year: 1, total_amount: 11 },
    { student: new mongoose.Types.ObjectId(), year: 1, total_amount: 22 },
  ]);
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, NODE_ENV: 'production', MONGO_URI: uri, PORT: String(port),
    APP_HOST: '127.0.0.1', ADMIN_API_PORT: String(await freePort()),
    STUDENT_API_PORT: String(await freePort()), TRUST_PROXY: 'true', APP_ORIGINS: base,
    BOOTSTRAP_ADMIN_EMAIL: '', BOOTSTRAP_ADMIN_PASSWORD: '' };
  const start = () => launch(process.execPath, ['backend/server.js'], { cwd: root, env });
  stack = start();
  await eventually(async () => (await fetch(base + '/health')).ok);

  const request = (endpoint, { method = 'GET', cookie, data, origin = base, headers = {} } = {}) =>
    fetch(base + endpoint, {
      method,
      headers: { Origin: origin, 'X-Forwarded-For': '192.0.2.10', ...(cookie && { Cookie: cookie }), ...headers,
        ...(data && { 'Content-Type': 'application/json' }) },
      body: data && JSON.stringify(data),
    });

  const check = async (endpoint, status, options) => {
    const response = await request(endpoint, options);
    assert.equal(response.status, status, endpoint);
    return response;
  };

  const login = async (role, email) => {
    const response = await check(`/api/${role}/auth/login`, 200, { method: 'POST', data: { email, password } });
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, new RegExp(`^__Host-udms_${role}=`));
    for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(cookie.includes(attribute));
    const body = await response.json();
    assert.equal(body.token, undefined);
    assert.equal((body.user || body.student).password, undefined);
    return cookie.split(';')[0];
  };

  await t.test('all portal builds and anonymous route boundaries', async () => {
    for (const endpoint of ['/', '/admin/dashboard', '/student/login']) {
      assert.match((await check(endpoint, 200)).headers.get('content-type'), /text\/html/);
    }
    await check('/api/admin/departments/public', 200);
    await check('/api/student/registration/departments', 200);
    for (const route of ['students', 'courses', 'departments', 'faculty', 'attendance', 'grades',
      'notifications', 'reports', 'resources', 'inventory', 'auth/profile']) {
      await check(`/api/admin/${route}`, 401);
    }
    for (const route of ['dashboard', 'courses', 'grades', 'attendance', 'notifications', 'fees', 'results']) {
      await check(`/api/student/student/${route}`, 401);
    }
    await check('/api/auth/register', 404, { method: 'POST', data: {} });
  });

  let adminCookie;
  let studentCookie;
  await t.test('login, role isolation and student record ownership', async () => {
    await check('/api/student/auth/login', 401,
      { method: 'POST', data: { email: 'pending@example.test', password } });
    await check('/api/admin/auth/login', 401,
      { method: 'POST', data: { email: student.email, password } });
    adminCookie = await login('admin', admin.email);
    studentCookie = await login('student', student.email);
    await check('/api/admin/students', 200, { cookie: adminCookie });
    await check('/api/admin/students', 401, { cookie: studentCookie });
    const courseData = { courseCode: 'TEST101', courseName: 'Integration Course', department: 'Computing',
      credits: 3, semester: '1', year: 1, schedule: { startTime: '09:00', endTime: '10:00' } };
    const course = await (await check('/api/admin/courses', 201, {
      method: 'POST', cookie: adminCookie, data: courseData,
    })).json();
    const catalog = '/api/student/registration/course/' + course._id;
    await check(catalog, 200);
    await check('/api/admin/courses/' + course._id, 200, {
      method: 'PUT', cookie: adminCookie, data: { status: 'inactive' },
    });
    await check(catalog, 404);
    await check('/api/student/auth/profile', 401, { cookie: adminCookie });
    const fees = await (await check('/api/student/student/fees', 200, { cookie: studentCookie })).json();
    assert.deepEqual(fees.map((fee) => fee.total_amount), [11]);
    const profile = await (await check('/api/student/auth/profile', 200, { cookie: studentCookie })).json();
    assert.equal(profile.studentId, student.studentId);
    await check('/api/student/auth/profile', 403, {
      method: 'PUT', cookie: studentCookie, data: { name: 'Outside Origin' }, origin: 'https://external.example.test',
    });
    await check('/api/student/auth/profile', 200, {
      method: 'PUT', cookie: studentCookie, data: { name: 'Updated Test Student' },
    });
  });

  await t.test('access requests, scoped notices and course assignments across both portals', async () => {
    const headers = { 'X-Forwarded-For': '192.0.2.20' };
    const call = async (endpoint, status, options = {}) =>
      check(endpoint, status, { ...options, headers });

    const access = { name: 'Request Student', email: 'request@example.test', studentId: 'REQUEST-1',
      department: 'Computing', year: 1, semester: '1', password };
    const registered = await (await call('/api/student/auth/register', 201, { method: 'POST', data: access })).json();
    assert.equal(registered.student.status, 'pending');
    assert.equal(registered.student.password, undefined);
    await call('/api/student/auth/register', 409, { method: 'POST', data: access });
    const attempt = { method: 'POST', data: { email: access.email, password } };
    const pendingLogin = await (await call('/api/student/auth/login', 401, attempt)).json();
    assert.match(pendingLogin.error, /awaiting administrator approval/);

    const pending = await (await call('/api/admin/students/pending', 200, { cookie: adminCookie })).json();
    const applicant = pending.find((record) => record.studentId === access.studentId);
    assert.ok(applicant?.registration_id);
    const roster = await (await call('/api/admin/students', 200, { cookie: adminCookie })).json();
    assert.ok(roster.some((record) => record.full_name === 'Imported Student'));

    const adminNotices = await (await call('/api/admin/notifications', 200, { cookie: adminCookie })).json();
    assert.ok(adminNotices.some((notice) => notice.recipientType === 'admins' && notice.message.includes(access.email)));
    const existingStudentNotices = await (await call('/api/student/student/notifications', 200,
      { cookie: studentCookie })).json();
    assert.ok(existingStudentNotices.every((notice) => !notice.message.includes(access.email)));

    const applicantPath = '/api/admin/students/' + applicant._id;
    await call(applicantPath + '/reject', 200, { method: 'PATCH', cookie: adminCookie });
    const declinedLogin = await (await call('/api/student/auth/login', 401, attempt)).json();
    assert.match(declinedLogin.error, /declined/);
    await call(applicantPath + '/approve', 200, { method: 'PATCH', cookie: adminCookie });
    const approvedLogin = await call('/api/student/auth/login', 200, attempt);
    const applicantCookie = approvedLogin.headers.get('set-cookie').split(';')[0];

    const faculty = await db.collection('faculties').insertOne({ name: 'Test Instructor' });
    const course = await (await call('/api/admin/courses', 201, { cookie: adminCookie, method: 'POST', data: {
      courseCode: 'TEST102', courseName: 'Enrollment Course', department: 'Computing', faculty: faculty.insertedId,
      credits: 3, semester: '1', year: 1, maxStudents: 1, schedule: { startTime: '09:00', endTime: '10:00' },
    } })).json();
    const coursePath = '/api/admin/courses/' + course._id;
    const coursesFor = async (cookie) => (await call('/api/student/student/courses', 200, { cookie })).json();
    await call(coursePath + '/enroll', 200, {
      method: 'POST', cookie: adminCookie, data: { studentId: applicant._id },
    });
    await call(applicantPath + '/enroll/' + course._id, 200, { method: 'POST', cookie: adminCookie });
    await call(coursePath + '/enroll', 409, {
      method: 'POST', cookie: adminCookie, data: { studentId: student._id },
    });
    assert.equal((await coursesFor(applicantCookie)).find((record) => record._id === course._id).faculty.name, 'Test Instructor');
    assert.ok(!(await coursesFor(studentCookie)).some((record) => record._id === course._id));
    const overview = await (await call('/api/student/student/dashboard', 200, { cookie: applicantCookie })).json();
    assert.ok(overview.courseRegistrations.enrolledCourses.some((record) => record._id === course._id));
    await call(applicantPath + '/unenroll/' + course._id, 200, { method: 'POST', cookie: adminCookie });
    assert.ok(!(await coursesFor(applicantCookie)).some((record) => record._id === course._id));

    const broadcast = { title: 'Student broadcast', message: 'Visible to all students', recipientType: 'students' };
    const directed = { title: 'Private student notice', message: 'Visible only to the approved applicant',
      recipientType: 'specific_users', recipients: [applicant._id] };
    const createNotice = async (data) =>
      (await call('/api/admin/notifications', 201, { cookie: adminCookie, method: 'POST', data })).json();
    const publicNotice = await createNotice(broadcast);
    const privateNotice = await createNotice(directed);
    const scheduled = await createNotice({
      ...directed, title: 'Scheduled private notice', scheduledDate: new Date(Date.now() + 60_000).toISOString(),
    });

    const notificationIds = async (cookie) => {
      const notices = await (await call('/api/student/student/notifications', 200, { cookie })).json();
      assert.ok(notices.every((notice) => notice.date && !Object.hasOwn(notice, 'recipients')));
      return notices.map((notice) => notice.id);
    };
    const applicantNotices = await notificationIds(applicantCookie);
    assert.ok(applicantNotices.includes(publicNotice._id));
    assert.ok(applicantNotices.includes(privateNotice._id));
    assert.ok(!applicantNotices.includes(scheduled._id));
    await call('/api/admin/notifications/' + scheduled._id + '/send', 200, { method: 'PUT', cookie: adminCookie });
    assert.ok((await notificationIds(applicantCookie)).includes(scheduled._id));
    const otherNotices = await notificationIds(studentCookie);
    assert.ok(otherNotices.includes(publicNotice._id));
    assert.ok(!otherNotices.includes(privateNotice._id));
    assert.ok(!otherNotices.includes(scheduled._id));
  });

  await t.test('socket authorization, persistent sessions, logout and password revocation', async () => {
    function connect(cookie) {
      const socket = io(base, { path: '/student-socket', transports: ['websocket'],
        reconnection: false, timeout: 2500, extraHeaders: { Origin: base, ...(cookie && { Cookie: cookie }) } });
      return new Promise((resolve) => {
        socket.once('connect', () => resolve(socket));
        socket.once('connect_error', () => { socket.close(); resolve(null); });
      });
    }
    assert.equal(await connect(), null);
    assert.equal(await connect(adminCookie), null);
    const socket = await connect(studentCookie);
    assert.ok(socket?.connected);
    const disconnected = new Promise((resolve) => socket.once('disconnect', resolve));
    await check('/api/student/auth/logout', 204, { method: 'POST', cookie: studentCookie });
    await check('/api/student/auth/profile', 401, { cookie: studentCookie });
    assert.equal(await connect(studentCookie), null);
    await disconnected;
    socket.close();

    const first = await login('student', student.email);
    const second = await login('student', student.email);
    stack.child.kill();
    await stack.done;
    stack = start();
    await eventually(async () => (await fetch(base + '/health')).ok);
    await check('/api/admin/auth/profile', 200, { cookie: adminCookie });
    await check('/api/student/auth/profile', 200, { cookie: first });

    await check('/api/student/auth/change-password', 200, {
      method: 'PUT', cookie: first, data: { currentPassword: password, newPassword: password + '-updated' },
    });
    await check('/api/student/auth/profile', 401, { cookie: first });
    await check('/api/student/auth/profile', 401, { cookie: second });

    const pending = await db.collection('students').findOne({ email: 'pending@example.test' });
    const studentPath = '/api/admin/students/' + pending._id;
    await check(studentPath + '/approve', 200, { method: 'PATCH', cookie: adminCookie });
    const pendingCookie = await login('student', pending.email);
    await db.collection('udmssessions').updateOne({ accountId: pending._id }, { $set: { expiresAt: new Date(0) } });
    await check('/api/student/auth/profile', 401, { cookie: pendingCookie });
    const approvedCookie = await login('student', pending.email);
    await check(studentPath + '/reject', 200, { method: 'PATCH', cookie: adminCookie });
    await check('/api/student/auth/profile', 401, { cookie: approvedCookie });
    await check(studentPath + '/approve', 200, { method: 'PATCH', cookie: adminCookie });
    await check('/api/student/auth/profile', 401, { cookie: approvedCookie });

    await check('/api/admin/auth/logout', 204, { method: 'POST', cookie: adminCookie });
    await check('/api/admin/auth/profile', 401, { cookie: adminCookie });
  });

  await t.test('login, registration and combined gateway rate limits', async () => {
    for (const role of ['admin', 'student']) {
      const attempts = 10 - (role === 'student' ? 2 : 0);
      for (let i = 0; i < attempts; i++) {
        await check(`/api/${role}/auth/login`, 401, {
          method: 'POST', data: { email: 'unused@example.test', password },
        });
      }
      const response = await check(`/api/${role}/auth/login`, 429, {
        method: 'POST', data: { email: 'unused@example.test', password },
      });
      assert.ok(response.headers.has('retry-after'));
    }
    for (let i = 0; i < 5; i++) {
      await check('/api/student/auth/register', 400, { method: 'POST', data: {} });
    }
    await check('/api/student/auth/register', 429, { method: 'POST', data: {} });
    for (let i = 0; i < 120; i++) {
      const endpoint = i % 2 ? '/api/student/registration/departments' : '/api/admin/departments/public';
      const response = await request(endpoint);
      if (response.status === 429) {
        assert.ok(response.headers.has('retry-after'));
        await check('/api/admin/departments/public', 429);
        await check('/api/student/registration/departments', 429);
        const otherClient = { headers: { 'X-Forwarded-For': '192.0.2.11' } };
        await check('/api/admin/departments/public', 200, otherClient);
        await check('/api/student/registration/departments', 200, otherClient);
        return;
      }
      assert.equal(response.status, 200);
    }
    assert.fail('Combined gateway limit did not return 429');
  });
});
