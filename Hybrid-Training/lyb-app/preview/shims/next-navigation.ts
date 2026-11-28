import { getQuery, navigate } from "./router";

export const useRouter = () => ({ push: navigate, replace: navigate });
export const useSearchParams = () => getQuery();
