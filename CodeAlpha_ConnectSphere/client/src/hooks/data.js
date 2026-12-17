import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query";
import { api } from "../services/api";
import { useSession } from "../context/session";
export const one = (path) => ({ queryKey: [path], queryFn: () => api(path) });
export const useOne = (path) => useQuery(one(path));
export function useList(path) {
  return useInfiniteQuery({
    queryKey: [path],
    initialPageParam: null,
    queryFn: ({ pageParam }) =>
      api(
        path +
          (pageParam
            ? (path.includes("?") ? "&" : "?") +
              "cursor=" +
              encodeURIComponent(pageParam)
            : ""),
      ),
    getNextPageParam: (p) => p.next,
    refetchInterval: path === "/notifications" ? 60000 : false,
  });
}
export function useAction() {
  const qc = useQueryClient(),
    { toast } = useSession();
  return useMutation({
    mutationFn: ([path, method, data]) => api(path, method, data),
    onSuccess: () => {
      qc.invalidateQueries();
    },
    onError: (e) => toast(e.message),
  });
}
