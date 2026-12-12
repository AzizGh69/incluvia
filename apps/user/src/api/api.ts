import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { request, requestEmpty } from './client';

const id = z.uuid();
const score = z.number().min(0).max(10).nullable();

export const sessionSchema = z.object({
  access_token: z.string().min(1),
  account: z.object({ id, display_name: z.string(), role: z.enum(['user', 'business', 'admin']) }),
});
export type Session = z.infer<typeof sessionSchema>;

export const placeSchema = z.object({
  id,
  name: z.string(),
  category: z.string(),
  city: z.string(),
  scores: z.object({ overall: score, mobility: score, sensory: score, vision: score, hearing: score }),
  is_sample: z.boolean(),
});
export type Place = z.infer<typeof placeSchema>;

export const placeDetailsSchema = placeSchema.extend({
  description: z.string().nullable(),
  address: z.string(),
  phone: z.string().nullable(),
  review_count: z.number().int(),
  average_stars: z.number().nullable(),
});

export const reviewSchema = z.object({
  id,
  author_name: z.string(),
  stars: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  image_url: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
export type Review = z.infer<typeof reviewSchema>;
export const reviewsSchema = z.object({ items: z.array(reviewSchema), total: z.number().int() });

export interface NewReview {
  stars: number;
  comment: string;
  image: File | null;
}

const PAGE = 10;
const path = (place: string) => `/establishments/${encodeURIComponent(place)}`;

export const api = {
  logIn: (email: string, password: string) => request('/auth/login', sessionSchema, { email, password }),
  signUp: (email: string, password: string, display_name: string) =>
    request('/auth/signup', sessionSchema, { email, password, display_name, role: 'user', language: 'fr' }),
  postReview: (place: string, { stars, comment, image }: NewReview) => {
    const form = new FormData();
    form.set('stars', String(stars));
    if (comment.trim()) form.set('comment', comment);
    if (image) form.set('image', image);
    return request(`${path(place)}/reviews`, reviewSchema, form);
  },
  reportReview: (place: string, review: string, reason: string) =>
    requestEmpty(`${path(place)}/reviews/${review}/reports`, { reason }),
};

export const queries = {
  places: () => queryOptions({ queryKey: ['places'], queryFn: () => request('/establishments', z.array(placeSchema)) }),
  place: (place: string) =>
    queryOptions({ queryKey: ['place', place, 'details'], queryFn: () => request(path(place), placeDetailsSchema) }),
  reviews: (place: string) =>
    infiniteQueryOptions({
      queryKey: ['place', place, 'reviews'],
      queryFn: ({ pageParam }) => request(`${path(place)}/reviews?limit=${PAGE}&offset=${pageParam}`, reviewsSchema),
      initialPageParam: 0,
      getNextPageParam: (last, all) => {
        const read = all.reduce((sum, page) => sum + page.items.length, 0);
        return last.items.length > 0 && read < last.total ? read : undefined;
      },
    }),
};
