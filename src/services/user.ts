import { type APIResponse } from "@/services/types";
import { type UpdateProfileFormValues } from "@/lib/definitions/update-profile-schema";

export const getCurrentUser = async (): Promise<APIResponse | undefined> => {
  const response = await fetch("/api/legacy-auth/profile", {
    method: "GET",
  });

  const data = (await response.json()) as APIResponse;

  if (!response.ok) {
    throw new Error(data.message);
  }

  return data;
};

export const updateUserProfile = async (
  profileData: Partial<UpdateProfileFormValues>,
): Promise<APIResponse> => {
  const response = await fetch("/api/legacy-auth/profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profileData),
  });

  const data = (await response.json()) as APIResponse;

  if (!response.ok) {
    throw new Error(data.message);
  }

  return data;
};
