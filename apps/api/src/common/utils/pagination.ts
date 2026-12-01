import type { PaginationMeta, PaginationQuery } from '@clinicpro/types';

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export function parsePagination(query: PaginationQuery): { page: number; pageSize: number; skip: number; take: number } {
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(Number(query.pageSize) || 20)));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function buildMeta(page: number, pageSize: number, total: number): PaginationMeta {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function paginate<T>(data: T[], page: number, pageSize: number, total: number): PaginatedResult<T> {
  return { data, meta: buildMeta(page, pageSize, total) };
}
