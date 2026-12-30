import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import type { ZodTypeProvider } from '../zod-adapter.ts';
import type { CreateUrl } from './create-url.ts';
import type { GetUrl } from './get-url.ts';

const createUrlBody = z.object({
  // Normalizing percent-encodes characters that PostgreSQL or the Location header would reject.
  longUrl: z.url({ protocol: /^https?$/, normalize: true }).max(2048),
  customAlias: z
    .string()
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/,
      'Must be 3 to 32 letters, digits, "_" or "-", starting with a letter or digit',
    )
    .refine((alias) => alias !== 'urls', 'This alias is reserved')
    .optional(),
  expiresAt: z.iso
    .datetime()
    .transform((value) => new Date(value))
    .refine((date) => date.getTime() > Date.now(), 'Must be in the future')
    .optional(),
});

const shortCodeParams = z.object({
  // Also keeps out %00, which PostgreSQL rejects. No length limit: SHORT_CODE_LENGTH is configurable.
  shortCode: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, 'Invalid short code'),
});

type UrlRoutesOptions = { createUrl: CreateUrl; getUrl: GetUrl; baseUrl: string };

export const urlRoutes: FastifyPluginAsync<UrlRoutesOptions> = async (
  app,
  { createUrl, getUrl, baseUrl },
) => {
  app
    .withTypeProvider<ZodTypeProvider>()
    .post('/urls', { schema: { body: createUrlBody } }, async (request, reply) => {
      const shortCode = await createUrl(request.body);
      return reply.code(201).send({ shortUrl: `${baseUrl}/${shortCode}` });
    });

  app
    .withTypeProvider<ZodTypeProvider>()
    .get('/:shortCode', { schema: { params: shortCodeParams } }, async (request, reply) => {
      const longUrl = await getUrl(request.params.shortCode);
      return reply.redirect(longUrl, 302);
    });
};
