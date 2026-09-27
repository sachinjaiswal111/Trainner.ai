import { useQuery } from "@tanstack/react-query";
import { meQueryKey } from "./auth.types";
import { getMe } from "./me.api";

export function useMe() {
  return useQuery({ queryKey: meQueryKey, queryFn: getMe, select: (res) => res.data.data });
}
