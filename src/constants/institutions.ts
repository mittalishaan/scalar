import type { Institution } from "@/types/domain";

export const supportedInstitutions = [
  {
    id: "west-valley",
    name: "West Valley College",
    canvasBaseUrl: "https://wvm.instructure.com",
    isSupported: true,
  },
  {
    id: "foothill",
    name: "Foothill College",
    canvasBaseUrl: "https://foothillcollege.instructure.com",
    isSupported: true,
  },
  {
    id: "sjcc",
    name: "San José City College",
    canvasBaseUrl: "https://sjeccd.instructure.com",
    isSupported: true,
  },
] as const satisfies readonly Institution[];

export const institutionById = (id: string): Institution | undefined =>
  supportedInstitutions.find((institution) => institution.id === id);

export const isAllowedCanvasBaseUrl = (value: string): boolean => {
  try {
    const candidate = new URL(value);
    return (
      candidate.protocol === "https:" &&
      supportedInstitutions.some(
        (institution) => new URL(institution.canvasBaseUrl).origin === candidate.origin,
      )
    );
  } catch {
    return false;
  }
};
