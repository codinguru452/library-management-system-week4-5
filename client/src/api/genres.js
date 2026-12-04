import api from "./api";
import { extractList } from "./normalizers";

export async function getGenres({ signal } = {}) {
  const response = await api.get("/genres", { signal });
  return extractList(response.data, "genres");
}