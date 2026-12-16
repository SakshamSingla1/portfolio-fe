import { useMemo } from "react";
import { API_METHOD } from "../utils/constant";
import { request } from ".";
import { replaceUrlParams } from "../utils/helper";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";

export const RESUME_URLS = {
  UPLOAD: "/resume/upload",
  GET_BY_PROFILE: "/resume",
  ACTIVATE: "/resume/activate",
  DELETE: "/resume/:resumeId",
  ATS_SCORE: "/resume/:resumeId/ats-score",
  ATS_SCORE_UPLOAD: "/resume/ats-score",
};

// ── ATS score (mirrors com.portfolio.ats.AtsReport) ─────────────────────────────
export type AtsStatus = "PASS" | "WARN" | "FAIL";

export interface AtsCheck {
  key: string;
  label: string;
  status: AtsStatus;
  points: number;
  maxPoints: number;
  detail: string;
  tip: string | null;
}

export interface AtsCategory {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  percent: number;
  checks: AtsCheck[];
}

export interface AtsReport {
  score: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs work";
  verdict: string;
  jobMatched: boolean;
  categories: AtsCategory[];
  topFixes: { category: string; label: string; tip: string; pointsAvailable: number }[];
  keywords: { matchPercent: number; matched: string[]; missing: string[]; skillsFound: string[] };
  stats: { pages: number; words: number; bullets: number; quantifiedBullets: number; actionVerbPercent: number; skillsFound: number; sectionsFound: number };
  analyzedAt: string;
}

// scoring is deterministic: a retry would only repeat a slow PDF parse
const NO_RETRY = { "axios-retry": { retries: 0 } } as unknown as { params: Record<string, unknown> };

export interface DocumentUploadResponse {
  id?: number | null;
  fileName: string;
  fileUrl: string;
  publicId: string;
  status: string;
  updatedAt: string;
}

export interface ResumeSearchParams {
  search?: string;
  page?: string;
  size?: string;
  sortDir?: string;
  sortBy?: string;
  status?: string;
}

export interface ResumeActivateRequest {
  resumeId: number | null;
}

export const useResumeService = () => {
  const { user } = useAuthenticatedUser();

  return useMemo(() => {
    const uploadResume = (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return request(
        API_METHOD.POST,
        RESUME_URLS.UPLOAD,
        user,
        formData
      );
    };

    const getByProfile = (params: ResumeSearchParams) => {
      const url = RESUME_URLS.GET_BY_PROFILE;
      return request(API_METHOD.GET, url, user, null, { params });
    };

    const activateResume = (data: ResumeActivateRequest) => {
      const url = RESUME_URLS.ACTIVATE;
      return request(API_METHOD.PUT, url, user, null, { params: { resumeId: data.resumeId } });
    };

    const deleteResume = (resumeId: number | null) => {
      const url = replaceUrlParams(RESUME_URLS.DELETE, { resumeId });
      return request(API_METHOD.DELETE, url, user, null);
    };

    const atsScore = (resumeId: number, jobDescription?: string) =>
      request(API_METHOD.POST, replaceUrlParams(RESUME_URLS.ATS_SCORE, { resumeId }), user,
        { jobDescription: jobDescription?.trim() || null }, NO_RETRY);

    const atsScoreUpload = (file: File, jobDescription?: string) => {
      const formData = new FormData();
      formData.append("file", file);
      if (jobDescription?.trim()) formData.append("jobDescription", jobDescription.trim());
      return request(API_METHOD.POST, RESUME_URLS.ATS_SCORE_UPLOAD, user, formData, NO_RETRY);
    };

    return {
      atsScore,
      atsScoreUpload,
      uploadResume,
      getByProfile,
      activateResume,
      deleteResume,
    };
  }, [user]);
};

export default useResumeService;
