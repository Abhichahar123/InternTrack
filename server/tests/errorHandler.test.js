// Unit tests for the central error handler, using a tiny Express app
// whose only route throws an unexpected error.
const express = require('express');
const request = require('supertest');
const { errorHandler } = require('../src/middleware/errorHandler');

function buildAppThatCrashes() {
  const app = express();
  app.get('/boom', () => {
    throw new Error('database password is hunter2');
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  const originalEnv = process.env.NODE_ENV;

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {}); // keep test output clean
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    jest.restoreAllMocks();
  });

  it('hides the stack trace and internal message in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await request(buildAppThatCrashes()).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Internal server error' });
  });

  it('includes the stack trace in development to help debugging', async () => {
    process.env.NODE_ENV = 'development';
    const res = await request(buildAppThatCrashes()).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body.stack).toContain('database password is hunter2');
  });
});
