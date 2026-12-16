import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useProfileService } from "../services/useProfileService";
import { useSeoMetaService, type SeoMetaDTO } from "../services/useSeoMetaService";
import { useExperienceService, type ExperienceResponse } from "../services/useExperienceService";
import { useProjectService, type ProjectResponse } from "../services/useProjectService";
import type { AiProposal } from "../services/useAiService";
import { HTTP_STATUS } from "../utils/types";

const ok = (res: any) => res?.status === HTTP_STATUS.OK || res?.status === HTTP_STATUS.CREATED;

/**
 * Applies one AI proposal the user approved, through the same endpoints the
 * forms use: load the current record, change only the proposed field, save it
 * back whole. Throws with a readable message if anything fails, so the card can
 * show it. NAVIGATE just opens the page.
 */
export const useApplyAiProposal = () => {
  const navigate = useNavigate();
  const profileService = useProfileService();
  const seoService = useSeoMetaService();
  const experienceService = useExperienceService();
  const projectService = useProjectService();

  return useCallback(async (p: AiProposal): Promise<void> => {
    const value = p.proposedValue ?? "";

    switch (p.type) {
      case "NAVIGATE": {
        if (p.route) navigate(p.route);
        return;
      }

      case "UPDATE_PROFILE": {
        const res = await profileService.get();
        if (!ok(res)) throw new Error("Couldn't load your profile");
        const profile = { ...res.data.data };
        if (p.field !== "title" && p.field !== "aboutMe" && p.field !== "availabilityNote") throw new Error("Unsupported profile field");
        profile[p.field] = value;
        const saved = await profileService.update(profile);
        if (!ok(saved)) throw new Error(saved?.data?.message || "Couldn't save your profile");
        return;
      }

      case "UPDATE_SEO": {
        const res = await seoService.getByPageKey("HOME");
        const current: SeoMetaDTO = ok(res) && res.data.data ? res.data.data : { pageKey: "HOME" };
        const next: SeoMetaDTO = { ...current, pageKey: "HOME" };
        if (p.field === "title") next.title = value;
        else if (p.field === "description") next.description = value;
        else if (p.field === "keywords") next.keywords = value.split(",").map((k) => k.trim()).filter(Boolean);
        else throw new Error("Unsupported SEO field");
        const saved = await seoService.upsert(next);
        if (!ok(saved)) throw new Error(saved?.data?.message || "Couldn't save SEO settings");
        return;
      }

      case "UPDATE_EXPERIENCE": {
        const res = await experienceService.getById(p.targetId ?? null);
        if (!ok(res)) throw new Error("Couldn't load that experience");
        const e: ExperienceResponse = res.data.data;
        const saved = await experienceService.update(p.targetId ?? null, {
          companyName: e.companyName,
          jobTitle: e.jobTitle,
          location: e.location,
          startDate: e.startDate,
          endDate: e.endDate ?? null,
          employmentStatus: e.employmentStatus,
          description: value,
          skillIds: (e.skills ?? []).map((s) => String(s.id)),
        });
        if (!ok(saved)) throw new Error(saved?.data?.message || "Couldn't save that experience");
        return;
      }

      case "UPDATE_PROJECT": {
        const res = await projectService.getById(p.targetId ?? null);
        if (!ok(res)) throw new Error("Couldn't load that project");
        const pr: ProjectResponse = res.data.data;
        const saved = await projectService.update(p.targetId ?? null, {
          projectName: pr.projectName,
          projectDescription: value,
          githubRepositories: pr.githubRepositories ?? [],
          projectLink: pr.projectLink,
          projectStartDate: pr.projectStartDate,
          projectEndDate: pr.projectEndDate,
          workStatus: pr.workStatus,
          projectImages: pr.projectImages ?? [],
          skillIds: (pr.skills ?? []).map((s) => s.id).filter((id): id is number => id !== null && id !== undefined),
        });
        if (!ok(saved)) throw new Error(saved?.data?.message || "Couldn't save that project");
        return;
      }
    }
  }, [navigate, profileService, seoService, experienceService, projectService]);
};
