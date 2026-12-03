import type { AxiosResponse } from "axios";
import apiClient from "./api";

/** The API wraps responses as { data }, so this returns the inner payload. */
const unwrap = <T>(request: Promise<AxiosResponse>) => request.then((res) => (res.data?.data ?? res.data) as T);

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  href: string;
}

export interface SearchSectionSummary {
  id: string;
  label: string;
  href: string;
  total: number;
  preview: SearchHit[];
}

export interface SearchModuleSummary {
  id: string;
  label: string;
  total: number;
  sections: SearchSectionSummary[];
  preview: SearchHit[];
}

export interface SearchSummary {
  query: string;
  modules: SearchModuleSummary[];
  /** True when one section failed on the server, so the list may be incomplete. */
  partial: boolean;
}

export interface SearchSectionPage {
  module: string;
  section: string;
  label: string;
  items: SearchHit[];
  total: number;
  page: number;
  limit: number;
}

export const searchService = {
  summary: (q: string, signal?: AbortSignal) => unwrap<SearchSummary>(apiClient.get("/search", { params: { q }, signal })),

  section: (moduleId: string, sectionId: string, q: string, page: number, limit: number, signal?: AbortSignal) =>
    unwrap<SearchSectionPage>(apiClient.get(`/search/${moduleId}/${sectionId}`, { params: { q, page, limit }, signal })),
};
