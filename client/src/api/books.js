import api from "./api";
import { extractList, extractOne } from "./normalizers";

export async function getBooks({ search = "", genreId = "", page = 1, limit = 50, signal } = {}) {
  const params = { page, limit };
  if (search.trim()) params.search = search.trim();
  if (genreId !== "") params.genreId = genreId;

  const response = await api.get("/books", { params, signal });
  return extractList(response.data, "books");
}

export async function getBookById(id, { signal } = {}) {
  const response = await api.get(`/books/${encodeURIComponent(id)}`, { signal });
  return extractOne(response.data, "book");
}