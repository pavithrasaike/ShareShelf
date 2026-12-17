import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

// Cloudinary is external; replace uploads with a stub so tests run offline.
vi.mock('../src/services/cloudinaryService.js', () => ({
  uploadImage: vi.fn(async () => ({ secure_url: 'https://img.test/photo.jpg', public_id: `test/${Date.now()}` })),
  deleteImage: vi.fn(async () => {}),
}));

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: BorrowRequest } = await import('../src/models/BorrowRequest.js');
const { default: Notification } = await import('../src/models/Notification.js');

const CSRF = { 'X-Requested-With': 'ShareShelf' };
const DAY = 24 * 60 * 60 * 1000;
const future = (days) => new Date(Date.now() + days * DAY).toISOString();

const registerUser = async (overrides = {}) => {
  const agent = request.agent(app);
  const email = overrides.email ?? `user${Math.random().toString(36).slice(2, 8)}@test.dev`;
  const res = await agent
    .post('/api/auth/register')
    .set(CSRF)
    .send({
      name: 'Test Member',
      email,
      password: 'Password123',
      confirmPassword: 'Password123',
      city: 'Coimbatore',
      ...overrides,
      email,
    });
  return { agent, res, user: res.body.data?.user };
};

const createListing = async (agent, overrides = {}) =>
  agent
    .post('/api/items')
    .set(CSRF)
    .field('title', overrides.title ?? 'Power Drill Set')
    .field('description', 'A reliable cordless drill with bits included.')
    .field('category', 'Tools & Equipment')
    .field('condition', 'Good')
    .field('city', 'Coimbatore')
    .field('area', 'RS Puram')
    .field('maxBorrowDays', String(overrides.maxBorrowDays ?? 14))
    .attach('images', Buffer.from('fake-image'), { filename: 'photo.jpg', contentType: 'image/jpeg' });

describe('Authentication', () => {
  it('registers a user, sets an HttpOnly cookie and never returns the password', async () => {
    const { res } = await registerUser({ email: 'new@test.dev' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.role).toBe('user');
    expect(res.headers['set-cookie'][0]).toMatch(/shareshelf_token=.*HttpOnly/);
  });

  it('rejects a duplicate email registration', async () => {
    await registerUser({ email: 'dup@test.dev' });
    const { res } = await registerUser({ email: 'dup@test.dev' });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  it('rejects mismatched passwords with a clear message', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set(CSRF)
      .send({ name: 'Mismatch', email: 'mm@test.dev', password: 'Password123', confirmPassword: 'Different1', city: 'Erode' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/do not match/);
  });

  it('rejects invalid login credentials', async () => {
    await registerUser({ email: 'login@test.dev' });
    const res = await request(app).post('/api/auth/login').set(CSRF).send({ email: 'login@test.dev', password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('blocks protected endpoints without a session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('blocks state-changing requests that lack the CSRF header', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(403);
  });
});

describe('Item listings', () => {
  it('creates a listing owned by the authenticated user and lists it', async () => {
    const { agent, user } = await registerUser();
    const created = await createListing(agent);
    expect(created.status).toBe(201);
    expect(created.body.data.item.owner.toString()).toBe(user._id);

    const list = await request(app).get('/api/items?category=Tools%20%26%20Equipment');
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
  });

  it('searches by name on the server', async () => {
    const { agent } = await registerUser();
    await createListing(agent, { title: 'Power Drill Set' });
    await createListing(agent, { title: 'Garden Hose' });
    const res = await request(app).get('/api/items?q=drill');
    expect(res.body.data.items.map((i) => i.title)).toEqual(['Power Drill Set']);
  });

  it('prevents editing another user’s listing', async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const created = await createListing(owner.agent);
    const itemId = created.body.data.item._id;

    const res = await other.agent
      .put(`/api/items/${itemId}`)
      .set(CSRF)
      .field('title', 'Hijacked title')
      .field('description', 'Trying to change somebody else’s listing.');
    expect(res.status).toBe(403);
  });

  it('allows the owner to update their own listing', async () => {
    const { agent } = await registerUser();
    const created = await createListing(agent);
    const itemId = created.body.data.item._id;
    const res = await agent.put(`/api/items/${itemId}`).set(CSRF).field('title', 'Updated Drill Name');
    expect(res.status).toBe(200);
    expect(res.body.data.item.title).toBe('Updated Drill Name');
  });
});

describe('Borrowing workflow', () => {
  const setupListing = async () => {
    const owner = await registerUser({ email: `owner${Math.random()}@test.dev` });
    const borrower = await registerUser({ email: `borrower${Math.random()}@test.dev` });
    const other = await registerUser({ email: `other${Math.random()}@test.dev` });
    const created = await createListing(owner.agent, { maxBorrowDays: 10 });
    return { owner, borrower, other, itemId: created.body.data.item._id };
  };

  const requestLoan = (agent, itemId, start, end) =>
    agent.post('/api/borrow').set(CSRF).send({ itemId, startDate: future(start), returnDate: future(end), message: 'Please' });

  it('creates a borrowing request and notifies the owner', async () => {
    const { owner, borrower, itemId } = await setupListing();
    const res = await requestLoan(borrower.agent, itemId, 2, 4);
    expect(res.status).toBe(201);
    expect(res.body.data.request.status).toBe('Pending');

    const notes = await Notification.find({ recipient: owner.user._id });
    expect(notes.length).toBeGreaterThan(0);
  });

  it('prevents borrowing your own item', async () => {
    const { owner, itemId } = await setupListing();
    const res = await requestLoan(owner.agent, itemId, 2, 4);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/own item/);
  });

  it('prevents a duplicate pending request for the same item', async () => {
    const { borrower, itemId } = await setupListing();
    await requestLoan(borrower.agent, itemId, 2, 4);
    const res = await requestLoan(borrower.agent, itemId, 6, 8);
    expect(res.status).toBe(409);
  });

  it('rejects a return date that is not after the start date', async () => {
    const { borrower, itemId } = await setupListing();
    const res = await requestLoan(borrower.agent, itemId, 4, 2);
    expect(res.status).toBe(400);
  });

  it('rejects a period longer than the owner’s maximum', async () => {
    const { borrower, itemId } = await setupListing();
    const res = await requestLoan(borrower.agent, itemId, 1, 20);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot exceed 10 days/);
  });

  it('lets only the owner approve, and approves a pending request', async () => {
    const { owner, borrower, other, itemId } = await setupListing();
    const created = await requestLoan(borrower.agent, itemId, 2, 4);
    const id = created.body.data.request._id;

    const forbidden = await other.agent.patch(`/api/borrow/${id}/approve`).set(CSRF);
    expect(forbidden.status).toBe(403);

    const approved = await owner.agent.patch(`/api/borrow/${id}/approve`).set(CSRF);
    expect(approved.status).toBe(200);
    expect(approved.body.data.request.status).toBe('Approved');
  });

  it('prevents overlapping approved bookings', async () => {
    const { owner, borrower, other, itemId } = await setupListing();
    const first = await requestLoan(borrower.agent, itemId, 2, 6);
    const second = await requestLoan(other.agent, itemId, 4, 8);
    expect(second.status).toBe(201);

    const ok = await owner.agent.patch(`/api/borrow/${first.body.data.request._id}/approve`).set(CSRF);
    expect(ok.status).toBe(200);

    const clash = await owner.agent.patch(`/api/borrow/${second.body.data.request._id}/approve`).set(CSRF);
    expect(clash.status).toBe(409);
    expect(clash.body.message).toMatch(/overlap/);
  });

  it('rejects a pending request', async () => {
    const { owner, borrower, itemId } = await setupListing();
    const created = await requestLoan(borrower.agent, itemId, 2, 4);
    const res = await owner.agent.patch(`/api/borrow/${created.body.data.request._id}/reject`).set(CSRF);
    expect(res.status).toBe(200);
    expect(res.body.data.request.status).toBe('Rejected');
  });

  it('marks an approved loan as returned and makes the listing available again', async () => {
    const { owner, borrower, itemId } = await setupListing();
    const created = await requestLoan(borrower.agent, itemId, 2, 4);
    const id = created.body.data.request._id;
    await owner.agent.patch(`/api/borrow/${id}/approve`).set(CSRF);

    // Put the loan in progress directly so the return path can be tested without waiting.
    await BorrowRequest.updateOne({ _id: id }, { $set: { status: 'Active', startDate: new Date(Date.now() - DAY) } });
    const returned = await owner.agent.patch(`/api/borrow/${id}/return`).set(CSRF);
    expect(returned.status).toBe(200);
    expect(returned.body.data.request.status).toBe('Returned');

    const { default: Item } = await import('../src/models/Item.js');
    const item = await Item.findById(itemId);
    expect(item.availability).toBe('Available');
  });
});

describe('Admin access', () => {
  it('rejects non-admin users', async () => {
    const { agent } = await registerUser({ email: 'plain@test.dev' });
    const res = await agent.get('/api/admin/stats');
    expect(res.status).toBe(403);
  });

  it('allows an admin to view statistics and suspend a member', async () => {
    const admin = await registerUser({ email: 'admin@test.dev' });
    await User.updateOne({ email: 'admin@test.dev' }, { $set: { role: 'admin' } });
    const member = await registerUser({ email: 'member@test.dev' });

    const stats = await admin.agent.get('/api/admin/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.data.totals.users).toBe(2);

    const suspended = await admin.agent
      .patch(`/api/admin/users/${member.user._id}/status`)
      .set(CSRF)
      .send({ isActive: false });
    expect(suspended.status).toBe(200);

    const blocked = await member.agent.get('/api/auth/me');
    expect(blocked.status).toBe(403);
  });
});

describe('Health check', () => {
  it('reports the API and database status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.database).toBe('connected');
    expect(mongoose.connection.readyState).toBe(1);
  });
});
