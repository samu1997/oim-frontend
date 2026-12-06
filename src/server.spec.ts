import type { NextFunction, Request, Response } from 'express';
import { vi } from 'vitest';

vi.mock('@angular/ssr/node', () => ({
  AngularNodeAppEngine: class {},
  createNodeRequestHandler: vi.fn(),
  isMainModule: vi.fn(() => false),
  writeResponseToNodeResponse: vi.fn(),
}));

import { app, applySecurityHeaders } from './server';

describe('server security headers', () => {
  it('disables the x-powered-by header on the Express app', () => {
    expect(app.enabled('x-powered-by')).toBe(false);
  });
});

describe('applySecurityHeaders', () => {
  it('sets X-Frame-Options DENY, CSP frame-ancestors none, nosniff, and Referrer-Policy', () => {
    const req = {} as Request;
    const setHeader = vi.fn();
    const res = { setHeader } as unknown as Response;
    const next = vi.fn() as unknown as NextFunction;

    applySecurityHeaders(req, res, next);

    expect(setHeader).toHaveBeenCalledWith('X-Frame-Options', 'DENY');
    expect(setHeader).toHaveBeenCalledWith('Content-Security-Policy', "frame-ancestors 'none'");
    expect(setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
    expect(setHeader).toHaveBeenCalledWith('Referrer-Policy', 'strict-origin-when-cross-origin');
    expect(next).toHaveBeenCalledTimes(1);
  });
});
