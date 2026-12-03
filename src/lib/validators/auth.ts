import { z } from 'zod';

export const customerSignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const customerSignUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  preferredLanguage: z.enum(['en', 'bn']).default('en'),
});

export const adminSignInSchema = z.object({
  orgCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,32}$/, 'Enter a valid Organization ID (e.g. PDC-DEMO-01)'),
  email: z.string().trim().email('Enter a valid work email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  preferredLanguage: z.enum(['en', 'bn']),
  largeTextMode: z.boolean(),
  lowDataMode: z.boolean(),
  notificationsEnabled: z.boolean(),
});
