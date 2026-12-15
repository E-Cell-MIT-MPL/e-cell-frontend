import { type RegisterIPCFormValues } from "@/lib/definitions/register-ipc-schema";
import { LEGACY_SUBMISSIONS_API } from "@/services/config";
import { APIResponse } from "@/services/types";

export const registerForIPC = async (
  ipcData: RegisterIPCFormValues,
): Promise<APIResponse | undefined> => {
  const response = await fetch(`${LEGACY_SUBMISSIONS_API}/ipc/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(ipcData),
  });
  const data = (await response.json()) as APIResponse;

  if (!response.ok) {
    throw new Error(data.message);
  }

  return data;
};
